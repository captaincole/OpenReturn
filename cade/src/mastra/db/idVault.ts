import { PLACEHOLDER_RE, placeholderPaths, type PlaceholderKind } from "@openreturn/engine";
import { isNarrative, tokenFitsField } from "../redact/idFields";
import { findAllIds, isIdField, labelFromKey, reusable } from "../redact/idMatcher";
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
    const examples = tokens.filter((token) => !/\d{4}/.test(token)).join(", ");
    super(
      `Unknown ID token${examples ? " " + examples : ""}. Pass a token exactly as it appeared in the conversation. ` +
        `Never make one up. If the number is new, ask the taxpayer to confirm it.`,
    );
    this.name = "UnknownTokenError";
  }
}

/* A stale or mismatched scope cannot read or extend another owner's vault. */
const OWNED_VAULT = `FROM id_vault v
  JOIN filing_members m USING (filing_id, user_id)
  WHERE v.filing_id = ? AND v.user_id = ? AND m.role = 'owner' AND m.revoked_at IS NULL`;

export async function allValues(scope: Scope): Promise<VaultEntry[]> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT kind, token, value ${OWNED_VAULT} ORDER BY v.created_at, token`,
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
      sql: `SELECT token ${OWNED_VAULT} AND value = ?`,
      args: [scope.filingId, scope.userId, value],
    });
  const existing = await stored();
  if (existing.rows[0]) return asStr(existing.rows[0].token);
  await db.execute({
    sql: `INSERT OR IGNORE INTO id_vault (filing_id, user_id, kind, token, value, created_at)
          SELECT m.filing_id, m.user_id, ?, '[' || ? || '-' ||
            (SELECT COUNT(*) + 1 FROM id_vault v
             WHERE v.filing_id = m.filing_id AND v.user_id = m.user_id AND v.kind = ?) || ']', ?, ?
          FROM filing_members m
          WHERE m.filing_id = ? AND m.user_id = ? AND m.role = 'owner' AND m.revoked_at IS NULL`,
    args: [kind, kind, kind, value, nowIso(), scope.filingId, scope.userId],
  });
  const token = asStr((await stored()).rows[0]?.token);
  if (!token) throw new Error(`id_vault: no token stored for a ${kind} value`);
  return token;
}

export async function valueFor(scope: Scope, token: string): Promise<string | undefined> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT value ${OWNED_VAULT} AND token = ?`,
    args: [scope.filingId, scope.userId, token],
  });
  return res.rows[0] ? asStr(res.rows[0].value) : undefined;
}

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

async function mapStrings(
  value: unknown,
  fn: (text: string, field: string) => Promise<string> | string,
  field = "",
): Promise<unknown> {
  if (typeof value === "string") return fn(value, field);
  if (typeof value === "number" && isIdField(field)) {
    const mapped = await fn(String(value), field);
    return mapped === String(value) ? value : mapped;
  }
  if (Array.isArray(value)) {
    const items = await Promise.all(value.map((item) => mapStrings(item, fn, field)));
    return items.every((item, index) => item === value[index]) ? value : items;
  }
  if (value !== null && typeof value === "object" && isPlainObject(value)) {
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

const isPlainObject = (value: object) => {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/* Whether any string under `value` holds a token. No database read. */
export function hasTokens(value: unknown): boolean {
  if (typeof value === "string") return new RegExp(PLACEHOLDER_RE.source).test(value);
  if (Array.isArray(value)) return value.some(hasTokens);
  if (value !== null && typeof value === "object")
    return Object.entries(value).some(([key, item]) => hasTokens(key) || hasTokens(item));
  return false;
}

/*
 * Resolve each token from this filing before the tool runs. In redacted mode
 * keep ambiguous short tokens in narrative text that will go back to a model.
 * Fact values and keys still get the original spelling.
 */
export async function resolveDeep<T>(scope: Scope, value: T, protectNotes = false): Promise<T> {
  const tokens = new Set<string>();
  await mapStrings(value, (text) => {
    for (const match of text.matchAll(PLACEHOLDER_RE)) tokens.add(match[0]);
    return text;
  });
  if (tokens.size === 0) return value;
  const byToken = new Map((await allValues(scope)).map((entry) => [entry.token, entry]));
  const unknown = [...tokens].filter((token) => !byToken.has(token));
  if (unknown.length > 0) throw new UnknownTokenError(unknown);
  return (await mapStrings(value, (text, field) =>
    text.replace(PLACEHOLDER_RE, (token) => {
      const entry = byToken.get(token)!;
      if (!tokenFitsField(field, entry.kind)) {
        throw new Error(
          "ID token kind does not match the destination field. Confirm the identifier.",
        );
      }
      if (protectNotes && isNarrative(labelFromKey(field)) && !reusable(entry)) return token;
      return entry.value;
    }),
  )) as T;
}

/* A fact, assumption or decision value that holds a token, or a near copy of one. */
export class TokenInValueError extends Error {
  constructor(paths: string[]) {
    super(
      `The record holds an ID token or a near copy of one (at ${paths.join(", ")}). ` +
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
export function assertNoTokenValue(
  key: string,
  value: unknown,
  supportingFactKeys?: string[],
): void {
  const paths = [
    ...placeholderPaths(key, "key", true),
    ...placeholderPaths(value, "value", true),
    ...placeholderPaths(supportingFactKeys, "supportingFactKeys", true),
  ];
  if (paths.length > 0) throw new TokenInValueError(paths);
}

/*
 * Replaces ID numbers with tokens. One tokenizer reads the vault once, then keeps
 * the entries it adds, so a payload with many strings costs one read.
 */
export interface Tokenizer {
  text(text: string, context?: string): Promise<string>;
  deep<T>(value: T): Promise<T>;
}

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
    const matches = findAllIds(input, known, context);
    if (!matches.length) return input;
    let out = "";
    let at = 0;
    for (const match of matches) {
      out += input.slice(at, match.start) + (await tokenOf(match.kind, match.value));
      at = match.end;
    }
    return out + input.slice(at);
  }

  async function deep<T>(value: T): Promise<T> {
    const before = byValue.size;
    const replace = (each: string, field: string) => text(each, labelFromKey(field));
    const result = await mapStrings(value, replace);
    /*
     * A note may quote a bare number whose label occurs in a sibling field.
     * On first sight, recheck the original payload with the newly learned IDs.
     */
    return (byValue.size === before ? result : await mapStrings(value, replace)) as T;
  }

  return { text, deep };
}

export async function tokenizeText(scope: Scope, text: string, context?: string): Promise<string> {
  return (await createTokenizer(scope)).text(text, context);
}

export async function tokenizeDeep<T>(scope: Scope, value: T): Promise<T> {
  return (await createTokenizer(scope)).deep(value);
}
