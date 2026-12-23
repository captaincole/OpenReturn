import { placeholderPaths, type PlaceholderKind } from "@openreturn/engine";
import { findAllIds, findKnownValues, withTokens, type IdMatch, type OnPage } from "../redact/find";
import { isIdField, labelFromKey } from "../redact/idFields";
import { KINDS } from "../redact/kinds";
import { nextToken } from "../redact/tokens";
import { asStr, ensureAppSchema, getAppDb, nowIso, type Scope } from "./appDb";

/*
 * The vault behind REDACT_IDS: each ID number the model is shown as a token, with
 * its real value. Tokens are per filing and stable: the same number always gets
 * the same token ([SSN-1]), so the model can still tell two people apart, and a
 * token never resolves in another filing. tax_facts keeps the real values; the
 * vault only maps them.
 *
 * The vault keeps a number exactly as it was written ("666-12-3456" and
 * "666123456" are two entries, [SSN-1] and [SSN-1b]: redact/tokens.ts), so a
 * token always resolves to the text it replaced. A fact key built from a TIN
 * (`w2.ein-987654321`) then comes back from the model as the same key.
 *
 * A token's text never changes, but the kind in it is only what the number was
 * first taken for. What decides where a number may go is what it was called
 * outright (`said`): by a word next to it, by the question it answers, by its
 * written form, by the field a tool returned it in. Nine bare digits with no
 * label are called nothing. redact/idResolve.ts reads this when a token comes
 * back from the model.
 */

export interface VaultEntry {
  /* The kind in the token's text. */
  kind: PlaceholderKind;
  token: string;
  value: string;
  /* The kinds this spelling was called outright; none when its kind was assumed. */
  said: PlaceholderKind[];
}

/* Scoped like the rest of app.db: the caller's Scope names the filing and its owner. */
const IN_VAULT = `FROM id_vault WHERE filing_id = ? AND user_id = ?`;

export async function allValues(scope: Scope): Promise<VaultEntry[]> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT kind, token, value, said ${IN_VAULT} ORDER BY created_at, token`,
    args: [scope.filingId, scope.userId],
  });
  return res.rows.map((row) => ({
    kind: asStr(row.kind) as PlaceholderKind,
    token: asStr(row.token),
    value: asStr(row.value),
    said: asStr(row.said).split(",").filter(Boolean) as PlaceholderKind[],
  }));
}

/*
 * The vault entry for a value as written: the one the filing already has for it,
 * of any kind, else a new one (redact/tokens.ts names it). Two calls at once can
 * pick the same new token: the table takes one, and the other picks again.
 * `known` saves a read: the filing's entries as the caller last saw them.
 *
 * `said` is whether the value was called this kind outright. A value the filing
 * already holds then gains the kind, if its form allows it: "the routing number
 * is 322271627" makes a number first typed bare a routing number too.
 */
async function entryFor(
  scope: Scope,
  kind: PlaceholderKind,
  value: string,
  said: boolean,
  known?: VaultEntry[],
): Promise<VaultEntry> {
  await ensureAppSchema();
  const db = getAppDb();
  const owner = [scope.filingId, scope.userId];
  let entries = known ?? (await allValues(scope));
  let entry = entries.find((each) => each.value === value);
  while (!entry) {
    const seen = entries.length;
    const next = nextToken(kind, value, entries);
    const { rowsAffected } = await db.execute({
      sql: `INSERT INTO id_vault (filing_id, user_id, kind, token, value, said, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
      args: [...owner, next.kind, next.token, value, said ? kind : "", nowIso()],
    });
    if (rowsAffected > 0) {
      entry = { ...next, value, said: said ? [kind] : [] };
      continue;
    }
    entries = await allValues(scope);
    entry = entries.find((each) => each.value === value);
    /* What took the value or its token is in view now, unless another owner's row did. */
    if (entries.length <= seen) throw new Error(`id_vault: no token stored for a ${kind} value`);
  }
  /* After an insert too: of two calls at once for a new value, one insert wins and the other's kind is added here. */
  if (said && !entry.said.includes(kind) && KINDS[kind].fits(value)) {
    await db.execute({
      sql: `UPDATE id_vault SET said = said || CASE WHEN said = '' THEN '' ELSE ',' END || ?
            WHERE filing_id = ? AND user_id = ? AND value = ?
              AND instr(',' || said || ',', ',' || ? || ',') = 0`,
      args: [kind, ...owner, value, kind],
    });
    entry.said.push(kind);
  }
  return entry;
}

export const tokenFor = async (scope: Scope, kind: PlaceholderKind, value: string, said = true) =>
  (await entryFor(scope, kind, value, said)).token;

/*
 * Map property names too: a fact key may itself contain a TIN. Use the
 * fact's key as the label for its value, including legacy numeric IDs.
 * Keep unmodified objects so processors can detect changes by identity.
 */
function fieldLabel(row: Record<string, unknown>, key: string) {
  if (key === "value" && typeof row.key === "string") return row.key;
  if (key === "decision" && typeof row.decisionKey === "string") return row.decisionKey;
  /* Form 1097-BTC box 2b is an account only when box 2a says so. */
  if (key === "box2bUniqueIdentifier" && row.box2aCode === "A") return "accountNumber";
  return key;
}

/*
 * What to put in place of one string. `field` is the label for it: a fact's key
 * for its value. `numeric` marks a number in a field that is not named for an
 * ID: long enough to be one, but as likely an amount.
 */
type Replace = (text: string, field: string, numeric?: boolean) => Promise<string> | string;

export async function mapStrings(value: unknown, fn: Replace, field = ""): Promise<unknown> {
  if (typeof value === "string") return fn(value, field);
  if (typeof value === "number") {
    const written = String(value);
    const idField = isIdField(field);
    if (!idField && !/^\d{8,}$/.test(written)) return value;
    const mapped = await fn(written, field, !idField);
    return mapped === written ? value : mapped;
  }
  if (Array.isArray(value)) {
    const items = await Promise.all(value.map((item) => mapStrings(item, fn, field)));
    return items.every((item, index) => item === value[index]) ? value : items;
  }
  /* A class instance too: a provider is sent its properties. Bytes are not text. */
  if (value !== null && typeof value === "object" && !ArrayBuffer.isView(value)) {
    const row = value as Record<string, unknown>;
    const entries = Object.entries(row);
    const mapped = await Promise.all(
      entries.map(async ([key, item]) => {
        const label = fieldLabel(row, key);
        return [await fn(key, ""), await mapStrings(item, fn, label)] as const;
      }),
    );
    if (
      mapped.every(([key, item], index) => key === entries[index][0] && item === entries[index][1])
    )
      return value;
    if (new Set(mapped.map(([key]) => key)).size !== mapped.length) {
      throw new Error("ID substitution would overwrite a field. Use distinct keys.");
    }
    return Object.fromEntries(mapped);
  }
  return value;
}

/* A fact, assumption or decision about to be stored with a token in it. */
export class TokenInValueError extends Error {
  constructor(paths: string[]) {
    super(
      `The record holds an ID token (at ${paths.join(", ")}). A token such as [SSN-1] stands in ` +
        `for a value in the conversation and is never stored. Nothing was recorded. ` +
        `Record the real value, or ask the taxpayer for it.`,
    );
    this.name = "TokenInValueError";
  }
}

/*
 * Refuses a key or value about to be stored that still holds a token. The tool
 * wrapper resolves a filing's tokens before this, so one here was made up or
 * came by a path with no wrapper, and the engine would refuse the whole return
 * over it. Only the exact form `[KIND-n]` counts: that is never real data, while
 * "Schwab Acct 2" and the key `account.ally-bank-2.interest` are.
 */
export function assertNoTokenValue(
  key: string,
  value: unknown,
  supportingFactKeys?: string[],
): void {
  const paths = [
    ...placeholderPaths(key, "key"),
    ...placeholderPaths(value, "value"),
    ...placeholderPaths(supportingFactKeys, "supportingFactKeys"),
  ];
  if (paths.length > 0) throw new TokenInValueError(paths);
}

/*
 * Replaces ID numbers with tokens. One tokenizer reads the vault once, then keeps
 * the entries it adds, so a payload with many strings costs one read, and a
 * string costs the same however many numbers the vault holds.
 */
export interface Tokenizer {
  text(text: string, context?: string): Promise<string>;
  /*
   * What `text` would replace, in order, for a caller that knows more of the text
   * than its words (documents/forModel.ts).
   */
  spans(text: string, page: OnPage): Promise<Array<{ start: number; end: number; token: string }>>;
  deep<T>(value: T): Promise<T>;
  /*
   * The same as `deep`, for the arguments of a tool call as the model wrote
   * them. A number there is still covered, but the field the model put it in
   * says nothing about what it is: otherwise the model could make a number fit
   * a field by misusing it there. In a tool's output only a field named for an
   * ID says it: a note or a message there may repeat the model's own words.
   */
  modelWrote<T>(value: T): Promise<T>;
  /*
   * The result of `run`, which reads something with this tokenizer, and reads it once
   * more when that put new values on file. A label may stand after a value, in another
   * field or on the next page: what was read before it was read without it. It costs
   * a second pass only when a value is new.
   */
  settled<T>(run: () => Promise<T>): Promise<T>;
}

/* Tokenizer.settled, over a vault that has grown when `size` has. */
const settledBy =
  (size: () => number) =>
  async <T>(run: () => Promise<T>): Promise<T> => {
    const before = size();
    const result = await run();
    return size() === before ? result : run();
  };

/* Longer strings seldom come twice. */
const SHORT = 500;

export async function createTokenizer(scope: Scope): Promise<Tokenizer> {
  const known: VaultEntry[] = await allValues(scope);
  const byValue = new Map(known.map((entry) => [entry.value, entry]));
  /*
   * Strings that hold nothing, with their context, as long as no value is new: one case
   * state has thousands of them, and a conversation replays several.
   */
  const clean = new Set<string>();
  const settled = settledBy(() => byValue.size);

  async function spanOf({ start, end, kind, value, explicit, also }: IdMatch, labels: boolean) {
    const said = labels && explicit ? [kind, ...(also ? [also] : [])] : [];
    let entry = byValue.get(value);
    if (!entry) {
      entry = await entryFor(scope, kind, value, said.length > 0, known);
      if (!byValue.has(value)) known.push(entry);
      clean.clear();
      byValue.set(value, entry);
    }
    for (const each of said) {
      if (!entry.said.includes(each)) await entryFor(scope, each, value, true, known);
    }
    return { start, end, token: entry.token };
  }

  async function spansOf(matches: IdMatch[], labels = true) {
    const spans = [];
    for (const match of matches) spans.push(await spanOf(match, labels));
    return spans;
  }

  async function text(input: string, context = "", labels = true): Promise<string> {
    const key = `${context}\n${input}`;
    if (clean.has(key)) return input;
    const spans = await spansOf(findAllIds(input, known, context), labels);
    if (spans.length > 0) return withTokens(input, spans);
    if (key.length < SHORT) clean.add(key);
    return input;
  }

  async function deep<T>(value: T, labels = true): Promise<T> {
    const replace: Replace = (each, field, numeric) => {
      const label = labelFromKey(field);
      /* A number in some other field is an ID only if the filing holds it. */
      if (numeric && findKnownValues(each, known).length === 0) return each;
      return text(each, label, labels && isIdField(field));
    };
    return (await mapStrings(value, replace)) as T;
  }

  return {
    text: (input, context) => settled(() => text(input, context)),
    spans: (input, page) => spansOf(findAllIds(input, known, "", page)),
    deep: (value) => settled(() => deep(value)),
    modelWrote: (value) => settled(() => deep(value, false)),
    settled,
  };
}
