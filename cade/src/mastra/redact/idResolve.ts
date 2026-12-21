import { PLACEHOLDER_RE } from "@openreturn/engine";
import type { Scope } from "../db/appDb";
import { allValues, mapStrings, type VaultEntry } from "../db/idVault";
import { fieldKind, labelFromKey, numberFitsField } from "./idFields";
import { compact } from "./idKnown";
import type { IdKind } from "./idMatcher";

/*
 * Tokens back into numbers, for a tool's input (redact/withIdTokens.ts), and
 * the two refusals that keep a wrong value out of the return:
 *
 * - a token this filing never issued (the model made it up);
 * - a number in a field of another kind: the spouse's SSN in routingNumber.
 *
 * Each refusal tells the model what to do next and holds no number.
 */

/* A token the model passed that this filing's vault does not hold. Tokens are not secret. */
export class UnknownTokenError extends Error {
  constructor(tokens: string[]) {
    const examples = tokens.filter((token) => !/\d{4}/.test(token)).join(", ");
    super(
      `Unknown ID token${examples ? " " + examples : ""}. Pass a token exactly as it appeared in the conversation. ` +
        `Never make one up. If the number is new, ask the taxpayer to confirm it.`,
    );
    this.name = "UnknownTokenError";
  }
}

const ANY_TOKEN = new RegExp(PLACEHOLDER_RE.source);

/* Whether any string under `value` holds a token. No database read. */
export function hasTokens(value: unknown): boolean {
  if (typeof value === "string") return ANY_TOKEN.test(value);
  if (Array.isArray(value)) return value.some(hasTokens);
  if (value !== null && typeof value === "object")
    return Object.entries(value).some(([key, item]) => hasTokens(key) || hasTokens(item));
  return false;
}

const KIND_NAMES: Record<IdKind, string> = {
  SSN: "an SSN",
  ITIN: "an ITIN",
  ATIN: "an ATIN",
  EIN: "an EIN",
  TIN: "a taxpayer ID number",
  RTN: "a routing number",
  ACCT: "an account number",
  ID: "an identifier such as a control or policy number",
};

/* Why a number may not go in a field, in words the model can act on. Names the field, never the number. */
function wrongField(field: string, said: readonly IdKind[]): string {
  const expected = fieldKind(labelFromKey(field)) as IdKind;
  const why = said.length
    ? `was given as ${said.map((kind) => KIND_NAMES[kind]).join(" and ")}`
    : `does not have the form of ${KIND_NAMES[expected]}`;
  return `This number ${why}, so it can't go in ${field}. Ask the taxpayer to confirm what the number is.`;
}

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
function saidByNumber(entries: VaultEntry[]): Map<string, IdKind[]> {
  const said = new Map<string, IdKind[]>();
  for (const entry of entries) {
    const key = compact(entry.value);
    said.set(key, [...new Set([...(said.get(key) ?? []), ...entry.said])]);
  }
  return said;
}

function tokensIn(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === "string")
    for (const [token] of value.matchAll(PLACEHOLDER_RE)) found.add(token);
  else if (Array.isArray(value)) for (const item of value) tokensIn(item, found);
  else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) tokensIn(item, tokensIn(key, found));
  }
  return found;
}

/*
 * Resolves each token under `input` from this filing's vault, to the text it
 * replaced. One exception: a token that is the whole value of a routing-number
 * field comes back as its nine digits, because the return needs exactly nine
 * and the model, which sees only the token, cannot take the dashes out.
 *
 * `redacting` is whether REDACT_IDS is on. Off, a token the vault knows still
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
  const value = await mapStrings(input, (text, field) =>
    text.replace(PLACEHOLDER_RE, (token) => {
      const entry = byToken.get(token);
      if (!entry) return token;
      const called = said.get(compact(entry.value)) ?? [];
      if (!numberFitsField(field, entry.value, called)) throw new Error(wrongField(field, called));
      const nine = fieldKind(labelFromKey(field)) === "RTN" && text.trim() === token;
      const real = nine ? entry.value.replace(/\D/g, "") : entry.value;
      used.set(`${token} ${real}`, { token, value: real });
      return real;
    }),
  );
  return { value: value as T, used: [...used.values()] };
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/*
 * The reverse of this call's swaps in one text: each value the tool was given
 * for a token, back as that token, the longest value first. Exact text only, so
 * a short account number is covered here and nowhere else in the conversation.
 * Not inside a longer number ("44556" in "1445560"), and not inside a token.
 */
export function putBackText(text: string, used: Substitution[]): string {
  if (used.length === 0) return text;
  const tokens = new Map(used.map(({ token, value }) => [value, token]));
  const values = [...tokens.keys()]
    .sort((left, right) => right.length - left.length)
    .map(
      (value) =>
        `${/^\d/.test(value) ? "(?<!\\d)" : ""}${escaped(value)}${/\d$/.test(value) ? "(?!\\d)" : ""}`,
    );
  const any = new RegExp(`${PLACEHOLDER_RE.source}|${values.join("|")}`, "g");
  return text.replace(any, (match, kind) => (kind ? match : (tokens.get(match) ?? match)));
}

/* The same over every string and property name of a tool's output. */
export async function putBack<T>(value: T, used: Substitution[]): Promise<T> {
  if (used.length === 0) return value;
  return (await mapStrings(value, (text) => putBackText(text, used))) as T;
}
