import { PLACEHOLDER_KINDS, PLACEHOLDER_RE, PLACEHOLDER_YEAR } from "@openreturn/engine";
import type { Scope } from "../db/appDb";
import { allValues, mapStrings, type VaultEntry } from "../db/idVault";
import { isNarrative, labelFromKey, valueFitsField } from "./idFields";
import { compact, plainNumber, UNSURE } from "./idText";
import { alike, fieldKind, isLastFour, type Kind, KINDS, onOneLine } from "./kinds";
import { kindOf } from "./tokens";
import { slugOf } from "./words";

/*
 * Tokens back into values, for a tool's input (redact/withIdTokens.ts), and
 * the five refusals that keep a wrong one out of the return:
 *
 * - a token this filing never issued (the model made it up);
 * - a value in a field of another kind: the spouse's SSN in routingNumber;
 * - an SSN of which the document shows only the last four digits, in a field that
 *   holds a tax ID;
 * - a miscopied token: "[ACCOUNT-1]" or "ORG-1" would otherwise be stored, and
 *   printed, as the account number or the payer;
 * - a value that still has the mark of what was hard to read.
 *
 * Each refusal tells the model what to do next and holds no value.
 */

/* A token the model passed that this filing's vault does not hold. Tokens are not secret. */
export class UnknownTokenError extends Error {
  constructor(tokens: string[]) {
    const examples = tokens.filter((token) => !/\d{4}/.test(token)).join(", ");
    super(
      `Unknown ID token${examples ? " " + examples : ""}. Pass a token exactly as it appeared in the conversation. ` +
        `Never make one up. If the value is new, ask the taxpayer to confirm it.`,
    );
    this.name = "UnknownTokenError";
  }
}

/* The tokens anywhere under a tool's input, property names included. No database read. */
export const tokensIn = (input: unknown) =>
  new Set(JSON.stringify(input ?? null).match(PLACEHOLDER_RE));

/* Why a value may not go in a field, in words the model can act on. Names the field, never the value. */
function wrongField(field: string, said: readonly Kind[]): string {
  const expected = fieldKind(labelFromKey(field)) as Kind;
  const why = said.length
    ? `was given as ${said.map((kind) => KINDS[kind].name).join(" and ")}`
    : `does not have the form of ${KINDS[expected].name}`;
  return `This value ${why}, so it can't go in ${field}. Ask the taxpayer to confirm what it is.`;
}

/*
 * A form may print only the last four digits of an SSN. That number says whose
 * the form is, and is no number to file with. The full one is named only when it is
 * the one number that ends so: two people's may.
 */
function maskedNumber(field: string, masked: VaultEntry, entries: VaultEntry[]): string {
  const full = entries.filter(
    ({ kind, value }) =>
      !isLastFour(value) && alike(kind, masked.kind) && value.slice(-4) === masked.value.slice(-4),
  );
  return (
    `The document shows only the last four digits of this number, so it can't go in ${field}. ` +
    (new Set(full.map(({ value }) => compact(value))).size === 1
      ? `${full[0].token} is the full number.`
      : `Leave the field out if the tool allows it, or ask the taxpayer for the full number.`)
  );
}

/*
 * What a model writes when it copies a token wrongly. In any field: a token in small
 * letters, with a space, or short of a bracket ("[org-1]", "[ORG-1", "ORG-1"), and one
 * of a kind there is not ("[PAYER-1]"). It would be stored as the payer's name.
 */
const NUMBER = String.raw`${PLACEHOLDER_YEAR}\d{1,3}[a-z]?`;
const TOKEN_WORDS = PLACEHOLDER_KINDS.join("|");
const MISCOPIED = [
  new RegExp(String.raw`\[(?:${TOKEN_WORDS})[-_ ]?${NUMBER}(?!\w)`, "i"),
  new RegExp(String.raw`(?<!\w)(?:${TOKEN_WORDS})-${NUMBER}\]`, "i"),
  new RegExp(String.raw`^\W*(?:${TOKEN_WORDS})-${NUMBER}\W*$`, "i"),
  /^\[(?=\d*[A-Z])[A-Z\d]{3,}-\d{1,3}\]$/,
];
/*
 * In a field that holds an ID also brackets around anything else, a kind word alone or
 * with a small number ("REDACTED", "ACCT#1", "ssn 2"), or that among other words ("the
 * ACCT-1 token"): no ID looks like that. A payer may well be called "Bank 1".
 */
const KIND_WORDS = [...PLACEHOLDER_KINDS, "ACCOUNT", "ROUTING", "BANK", "REDACTED"].join("|");
/* The year of a birth date's token, however it is joined on: "DOB 1982-1". */
const YEAR = String.raw`(?:(?<=DOB[^a-z0-9]{0,2})\d{4}-)?`;
const KIND_WORD_ALONE = new RegExp(
  `^[^a-z0-9]*(?:${KIND_WORDS})[^a-z0-9]*${YEAR}(?:\\d{1,3}[a-z]?)?[^a-z0-9]*$` +
    `|(?<![a-z0-9])(?:${KIND_WORDS})[-_ #]*${YEAR}\\d{1,2}[a-z]?(?![a-z0-9-])`,
  "i",
);
/* A property's name has no field to name. */
const named = (field: string) => field || "a property's name";
const notAToken = (field: string) =>
  `The value for ${named(field)} is not a token from this conversation. Nothing was done. ` +
  `Pass the token exactly as it was shown, brackets included, or ask the taxpayer for the value.`;

/*
 * A value that is passed with its mark (documents/forModel.ts) was not asked about, and
 * nothing that is stored could show the doubt. In the model's own words it is no value.
 */
const MARK = UNSURE.trim();
const isOwnWords = (label: string) => isNarrative(label) || /^(?:title|detail)$/.test(label);
const stillUnsure = (field: string) =>
  `The value for ${named(field)} is marked ${MARK}: it was hard to read. Nothing was done. ` +
  `Ask the taxpayer to confirm it or to type it, then pass it without the mark.`;

/*
 * `rest` is what stands around the filing's tokens. With the flag off only the fields of a
 * kind are held to a form.
 */
function refuseByForm(text: string, field: string, rest: string, redacting: boolean): void {
  const label = labelFromKey(field);
  const kind = fieldKind(label);
  const row = kind && KINDS[kind];
  if (!row && !redacting) return;
  if (text.includes(MARK) && !isOwnWords(label)) throw new Error(stillUnsure(field));
  /* "id1@example.com" starts like a token's name and is an address. */
  const holdsId = row && row.family !== "word" && !(row.family === "contact" && row.fits(text));
  const others = text.replace(PLACEHOLDER_RE, "");
  if (
    (row && /[[\]]/.test(rest)) ||
    (holdsId && rest === text && KIND_WORD_ALONE.test(text)) ||
    MISCOPIED.some((form) => form.test(others))
  )
    throw new Error(notAToken(field));
}

/*
 * A fact key, or a part of one that the model may choose ("studentSlug"). The tools
 * build a key from a name's slug, so that is what a name's token becomes there:
 * "dependents.[NAME-3]-[NAME-1]" is the key of "dependents.theo-whitfield".
 */
const SLUG_FIELD = /(?:^| )(?:slug|keys?|id)$/;

/* One swap this call made: the token the model wrote and the text the tool got for it. */
export interface Substitution {
  token: string;
  value: string;
}

export interface Resolved<T> {
  value: T;
  used: Substitution[];
}

/* Every spelling of one number shares what it was called. */
function saidByNumber(entries: VaultEntry[]): Map<string, Kind[]> {
  const said = new Map<string, Kind[]>();
  for (const entry of entries) {
    const key = compact(entry.value);
    said.set(key, [...new Set([...(said.get(key) ?? []), ...entry.said])]);
  }
  return said;
}

/*
 * Resolves each token under `input` from this filing's vault, to the text it
 * replaced, in plain digits and dashes if it was typed with look-alikes. The
 * model sees only the token, so what a field needs is done here for it:
 *
 * - alone in an ID field, with or without a period or a quote around it, the
 *   token becomes the number alone, in the one form the field takes (the nine
 *   digits of a routing number: kinds.ts, inField);
 * - in a fact key, the token of a word becomes its slug (SLUG_FIELD);
 * - in a fact's value, a token for an amount that was taken for an account
 *   number becomes a number (factAmounts), as the model would have written it.
 *   As text the return would not count it.
 *
 * `redacting` is whether local reading is on. Off, a token the vault knows still
 * resolves (the thread may date from a time it was on), and other text of that
 * shape is left as written: on an instance that never used the flag it is the
 * taxpayer's own words.
 */
export async function resolveDeep<T>(
  scope: Scope,
  input: T,
  redacting = true,
): Promise<Resolved<T>> {
  const tokens = tokensIn(input);
  const entries = tokens.size > 0 ? await allValues(scope) : [];
  const byToken = new Map(entries.map((entry) => [entry.token, entry]));
  const unknown = [...tokens].filter((token) => !byToken.has(token));
  if (redacting && unknown.length > 0) throw new UnknownTokenError(unknown);
  if (!redacting && unknown.length === tokens.size) return { value: input, used: [] };
  const said = saidByNumber(entries);
  const used = new Map<string, Substitution>();
  const heldAs = (kind: Kind) =>
    entries.filter((entry) => entry.kind === kind).map((entry) => entry.value);
  const value = await mapStrings(factAmounts(input, byToken), (text, field) => {
    const label = labelFromKey(field);
    const expected = fieldKind(label);
    const row = expected && KINDS[expected];
    const words = row?.family === "word";
    const rest = text.replace(PLACEHOLDER_RE, (token) => (byToken.has(token) ? "" : token));
    refuseByForm(text, field, rest, redacting);
    const alone = rest !== text && !/[\p{L}\d]/u.test(rest);
    const isSlug = SLUG_FIELD.test(label);
    /* What the model put around the token goes, and the value stays whole: "+44 20 7946 0958". */
    const own = row && !words && alone ? text.replace(/^[^[]+|[^\]]+$/g, "") : text;
    const resolved = own.replace(PLACEHOLDER_RE, (token) => {
      const entry = byToken.get(token);
      if (!entry) return token;
      if (expected && alike(expected, "TIN") && isLastFour(entry.value)) {
        throw new Error(maskedNumber(field, entry, entries));
      }
      const called = said.get(compact(entry.value)) ?? [];
      /* Among a field's words may stand a number that is none of them: "Ally, account [ACCT-1]". */
      if ((alone || !words) && !valueFitsField(field, entry.value, called)) {
        throw new Error(wrongField(field, called));
      }
      /* No swap to undo: the slug in the output is a spelling of its own (knownNames.ts). */
      const isWord = KINDS[entry.kind].family === "word";
      if (isSlug && isWord) return slugOf(entry.value);
      const plain = isWord ? onOneLine(plainNumber(entry.value)) : plainNumber(entry.value);
      const real = (alone && row?.inField?.(plain, heldAs(expected!))) || plain;
      used.set(`${token} ${real}`, { token, value: real });
      return real;
    });
    return resolved;
  });
  return { value: value as T, used: [...used.values()] };
}

/*
 * The same for what Canon answers about the facts it was given: it is stored and shown, and
 * fills in no field, so nothing is asked of a value. One stored with a slip in it, such as a
 * routing number that fails its checksum, must not fail the review. A token that the filing
 * never issued stays as written.
 */
export async function quoted<T>(scope: Scope, input: T): Promise<T> {
  if (tokensIn(input).size === 0) return input;
  const byToken = new Map((await allValues(scope)).map((entry) => [entry.token, entry]));
  return (await mapStrings(factAmounts(input, byToken), (text, field) => {
    const isSlug = SLUG_FIELD.test(labelFromKey(field));
    return text.replace(PLACEHOLDER_RE, (token) => {
      const entry = byToken.get(token);
      const isWord = entry && KINDS[entry.kind].family === "word";
      return isWord && isSlug ? slugOf(entry.value) : (entry?.value ?? token);
    });
  })) as T;
}

/*
 * The facts under a tool's input with each account token that stands alone
 * where no ID belongs, and is short enough to be an amount, as that number.
 */
function factAmounts<T>(input: T, byToken: Map<string, VaultEntry>, field?: string): T {
  const each = (value: unknown, name?: string) => factAmounts(value, byToken, name);
  let value: unknown = input;
  if (typeof input === "string") {
    const entry =
      field === undefined || fieldKind(labelFromKey(field)) ? undefined : byToken.get(input);
    if (entry?.kind === "ACCT" && /^[1-9]\d{3,6}$/.test(entry.value)) value = Number(entry.value);
  } else if (Array.isArray(input)) {
    value = input.map((item) => each(item, field));
  } else if (input !== null && typeof input === "object") {
    const row = input as Record<string, unknown>;
    const isFact = field === undefined && typeof row.key === "string" && "value" in row;
    const under = (key: string) => (isFact && key === "value" ? String(row.key) : field && key);
    value = Object.fromEntries(
      Object.entries(row).map(([key, item]) => [key, each(item, under(key))]),
    );
  }
  return value as T;
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/*
 * The reverse of this call's swaps in one text: each value the tool was given
 * for a token, back as that token, the longest value first. Exact text only, so
 * a short account number is covered here and nowhere else in the conversation.
 * Not inside a longer number ("44556" in "1445560") or, for a word, a longer
 * word ("Al" in "Also"), and not inside a token.
 */
export function putBackText(text: string, used: Substitution[]): string {
  if (used.length === 0) return text;
  const tokens = new Map(used.map(({ token, value }) => [value, token]));
  const patterns = [...tokens]
    .sort(([left], [right]) => right.length - left.length)
    .map(([value, token]) => {
      if (KINDS[kindOf(token)].family === "word")
        return `(?<![\\p{L}\\d])${escaped(value)}(?![\\p{L}\\d])`;
      return `${/^\d/.test(value) ? "(?<!\\d)" : ""}${escaped(value)}${/\d$/.test(value) ? "(?!\\d)" : ""}`;
    });
  const any = new RegExp(`${PLACEHOLDER_RE.source}|${patterns.join("|")}`, "gu");
  return text.replace(any, (match, kind) => (kind ? match : (tokens.get(match) ?? match)));
}

/* The same over every string and property name of a tool's output. */
export async function putBack<T>(value: T, used: Substitution[]): Promise<T> {
  if (used.length === 0) return value;
  return (await mapStrings(value, (text) => putBackText(text, used))) as T;
}
