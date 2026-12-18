import { PLACEHOLDER_RE, placeholderPaths, type PlaceholderKind } from "@openreturn/engine";
import {
  findIds,
  findKnownValues,
  labelFromKey,
  normalizeSeparators,
  reusable,
} from "../redact/idMatcher";
import { asStr, ensureAppSchema, getAppDb, nowIso, type Scope } from "./appDb";

/*
 * The vault behind REDACT_IDS: each ID number the model is shown as a token, with
 * its real value. Tokens are per filing and stable: the same number always gets
 * the same token ([SSN-1]), so the model can still tell two people apart, and a
 * token never resolves in another filing. tax_facts keeps the real values; the
 * vault only maps them.
 *
 * The vault keeps a number exactly as it was written ("666-12-3456" and
 * "666123456" are two entries), so a token always resolves to the text it
 * replaced. A fact key built from a TIN (`w2.ein-987654321`) then comes back
 * from the model as the same key.
 */

export interface VaultEntry {
  kind: PlaceholderKind;
  token: string;
  value: string;
}

/* A token the model passed that this filing's vault does not hold. Tokens are not secret. */
export class UnknownTokenError extends Error {
  constructor(tokens: string[]) {
    super(
      `Unknown ID token ${tokens.join(", ")}. Pass a token exactly as it appeared in the conversation; ` +
        `never make one up. If the number is new, ask the taxpayer to confirm it.`,
    );
    this.name = "UnknownTokenError";
  }
}

export async function allValues(scope: Scope): Promise<VaultEntry[]> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT kind, token, value FROM id_vault
          WHERE filing_id = ? AND user_id = ? ORDER BY created_at, token`,
    args: [scope.filingId, scope.userId],
  });
  return res.rows.map((row) => ({
    kind: asStr(row.kind) as PlaceholderKind,
    token: asStr(row.token),
    value: asStr(row.value),
  }));
}

/*
 * The token for a value as written: the one the filing already has for it, of any
 * kind, else a new one numbered after the kind's last. One statement inserts, so
 * two calls at once cannot take the same number.
 */
export async function tokenFor(
  scope: Scope,
  kind: PlaceholderKind,
  value: string,
): Promise<string> {
  await ensureAppSchema();
  const db = getAppDb();
  const stored = async () =>
    db.execute({
      sql: `SELECT token FROM id_vault WHERE filing_id = ? AND value = ?`,
      args: [scope.filingId, value],
    });
  const existing = await stored();
  if (existing.rows[0]) return asStr(existing.rows[0].token);
  await db.execute({
    sql: `INSERT OR IGNORE INTO id_vault (filing_id, user_id, kind, token, value, created_at)
          SELECT ?, ?, ?, '[' || ? || '-' || (COUNT(*) + 1) || ']', ?, ?
          FROM id_vault WHERE filing_id = ? AND kind = ?`,
    args: [scope.filingId, scope.userId, kind, kind, value, nowIso(), scope.filingId, kind],
  });
  const token = asStr((await stored()).rows[0]?.token);
  if (!token) throw new Error(`id_vault: no token stored for a ${kind} value`);
  return token;
}

export async function valueFor(scope: Scope, token: string): Promise<string | undefined> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT value FROM id_vault WHERE filing_id = ? AND user_id = ? AND token = ?`,
    args: [scope.filingId, scope.userId, token],
  });
  return res.rows[0] ? asStr(res.rows[0].value) : undefined;
}

/*
 * Calls `fn` on every string under `value`, with the name of the field that holds
 * it. An array or object in which nothing changed comes back as the same object,
 * so a caller can tell a change by identity.
 */
async function mapStrings(
  value: unknown,
  fn: (text: string, field: string) => Promise<string> | string,
  field = "",
): Promise<unknown> {
  if (typeof value === "string") return fn(value, field);
  if (Array.isArray(value)) {
    const items = await Promise.all(value.map((item) => mapStrings(item, fn, field)));
    return items.every((item, index) => item === value[index]) ? value : items;
  }
  if (value !== null && typeof value === "object" && isPlainObject(value)) {
    const entries = await Promise.all(
      Object.entries(value).map(
        async ([key, item]) => [key, item, await mapStrings(item, fn, key)] as const,
      ),
    );
    if (entries.every(([, before, after]) => before === after)) return value;
    return Object.fromEntries(entries.map(([key, , after]) => [key, after]));
  }
  return value;
}

const isPlainObject = (value: object) => {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/* Whether any string under `value` holds a token. No database read. */
export function hasTokens(value: unknown): boolean {
  if (typeof value === "string") return new RegExp(PLACEHOLDER_RE.source).test(value);
  if (Array.isArray(value)) return value.some(hasTokens);
  if (value !== null && typeof value === "object") return Object.values(value).some(hasTokens);
  return false;
}

/*
 * Swaps every token under `value` for the exact text it replaced, for a tool's
 * input. A token the filing's vault does not hold throws: a made-up token must
 * never reach a fact.
 */
export async function resolveDeep<T>(scope: Scope, value: T): Promise<T> {
  const tokens = new Set<string>();
  await mapStrings(value, (text) => {
    for (const match of text.matchAll(PLACEHOLDER_RE)) tokens.add(match[0]);
    return text;
  });
  if (tokens.size === 0) return value;
  const byToken = new Map((await allValues(scope)).map((entry) => [entry.token, entry.value]));
  const unknown = [...tokens].filter((token) => !byToken.has(token));
  if (unknown.length > 0) throw new UnknownTokenError(unknown);
  return (await mapStrings(value, (text) =>
    text.replace(PLACEHOLDER_RE, (token) => byToken.get(token) ?? token),
  )) as T;
}

/* A fact, assumption or decision value that holds a token, or a near copy of one. */
export class TokenInValueError extends Error {
  constructor(key: string, paths: string[]) {
    super(
      `${key}: the value holds an ID token or a near copy of one (at ${paths.join(", ")}). ` +
        `Pass a token exactly as it appeared in the conversation, such as [SSN-1], or the real number.`,
    );
    this.name = "TokenInValueError";
  }
}

/*
 * Refuses a value about to be stored that still holds a token or a near copy
 * ("ACCT-1", "[SSN-01]"). The tool wrapper resolves real tokens before this, so
 * one here was mistyped or made up: refusing the write keeps it out of the
 * filing, where the engine would refuse the whole return.
 */
export function assertNoTokenValue(key: string, value: unknown): void {
  const paths = placeholderPaths(value, "value", true);
  if (paths.length > 0) throw new TokenInValueError(key, paths);
}

/*
 * Replaces ID numbers with tokens. One tokenizer reads the vault once, then keeps
 * the entries it adds, so a payload with many strings costs one read.
 */
export interface Tokenizer {
  text(text: string, context?: string): Promise<string>;
  deep<T>(value: T): Promise<T>;
}

/* A string with no run of six digits, separators taken out, holds nothing to find. */
const mayHoldId = (text: string) => /\d{6}/.test(normalizeSeparators(text).replace(/[-. ]/g, ""));

export async function createTokenizer(scope: Scope): Promise<Tokenizer> {
  const known: VaultEntry[] = await allValues(scope);
  const byValue = new Map(known.map((entry) => [entry.value, entry]));

  async function tokenOf(kind: PlaceholderKind, value: string): Promise<string> {
    let entry = byValue.get(value);
    if (!entry) {
      entry = { kind, value, token: await tokenFor(scope, kind, value) };
      byValue.set(value, entry);
      known.push(entry);
    }
    return entry.token;
  }

  async function text(input: string, context = ""): Promise<string> {
    if (!mayHoldId(input)) return input;
    const spans: Array<{ start: number; end: number; token: string }> = [];
    for (const match of findKnownValues(input, known.filter(reusable))) {
      const token = await tokenOf(match.kind, input.slice(match.start, match.end));
      spans.push({ start: match.start, end: match.end, token });
    }
    for (const match of findIds(input, context)) {
      if (spans.some((span) => match.start < span.end && match.end > span.start)) continue;
      spans.push({
        start: match.start,
        end: match.end,
        token: await tokenOf(match.kind, match.value),
      });
    }
    if (spans.length === 0) return input;
    spans.sort((left, right) => left.start - right.start);
    let out = "";
    let at = 0;
    for (const span of spans) {
      out += input.slice(at, span.start) + span.token;
      at = span.end;
    }
    return out + input.slice(at);
  }

  return {
    text,
    deep: async <T>(value: T) =>
      (await mapStrings(value, (each, field) => text(each, labelFromKey(field)))) as T,
  };
}

export async function tokenizeText(scope: Scope, text: string, context?: string): Promise<string> {
  return (await createTokenizer(scope)).text(text, context);
}

export async function tokenizeDeep<T>(scope: Scope, value: T): Promise<T> {
  return (await createTokenizer(scope)).deep(value);
}
