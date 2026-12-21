import { placeholderPaths, type PlaceholderKind } from "@openreturn/engine";
import { hasShapeOf } from "../redact/idFields";
import { findAllIds, isIdField, labelFromKey, type IdMatch } from "../redact/idMatcher";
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
 * The token for a value as written: the one the filing already has for it, of any
 * kind, else a new one numbered after the kind's last. One statement inserts, so
 * two calls at once cannot take the same number.
 *
 * `said` is whether the value was called this kind outright. A value the filing
 * already holds then gains the kind, if its form allows it: "the routing number
 * is 322271627" makes a number first typed bare a routing number too.
 */
export async function tokenFor(
  scope: Scope,
  kind: PlaceholderKind,
  value: string,
  said = true,
): Promise<string> {
  await ensureAppSchema();
  const db = getAppDb();
  const owner = [scope.filingId, scope.userId];
  const stored = async () =>
    asStr(
      (await db.execute({ sql: `SELECT token ${IN_VAULT} AND value = ?`, args: [...owner, value] }))
        .rows[0]?.token,
    );
  let token = await stored();
  if (!token) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO id_vault (filing_id, user_id, kind, token, value, said, created_at)
            VALUES (?, ?, ?, '[' || ? || '-' ||
              (SELECT COUNT(*) + 1 ${IN_VAULT} AND kind = ?) || ']', ?, ?, ?)`,
      args: [...owner, kind, kind, ...owner, kind, value, said ? kind : "", nowIso()],
    });
    token = await stored();
    if (!token) throw new Error(`id_vault: no token stored for a ${kind} value`);
  }
  /* After an insert too: of two calls at once for a new value, one insert wins and the other's kind is added here. */
  if (said && hasShapeOf(kind, value)) {
    await db.execute({
      sql: `UPDATE id_vault SET said = said || CASE WHEN said = '' THEN '' ELSE ',' END || ?
            WHERE filing_id = ? AND user_id = ? AND value = ?
              AND instr(',' || said || ',', ',' || ? || ',') = 0`,
      args: [kind, ...owner, value, kind],
    });
  }
  return token;
}

export async function valueFor(scope: Scope, token: string): Promise<string | undefined> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT value ${IN_VAULT} AND token = ?`,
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

export async function mapStrings(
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

/* A fact, assumption or decision about to be stored with a token in it. */
export class TokenInValueError extends Error {
  constructor(paths: string[]) {
    super(
      `The record holds an ID token (at ${paths.join(", ")}). A token such as [SSN-1] stands in ` +
        `for a number in the conversation and is never stored. Nothing was recorded. ` +
        `Record the real number, or ask the taxpayer for it.`,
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
  deep<T>(value: T): Promise<T>;
  /*
   * The same as `deep`, for the arguments of a tool call as the model wrote
   * them. A number there is still covered, but the field the model put it in
   * says nothing about what it is: otherwise the model could make a number fit
   * a field by misusing it there.
   */
  modelWrote<T>(value: T): Promise<T>;
}

export async function createTokenizer(scope: Scope): Promise<Tokenizer> {
  const known: VaultEntry[] = await allValues(scope);
  const byValue = new Map(known.map((entry) => [entry.value, entry]));

  async function tokenOf({ kind, value, explicit }: IdMatch, labels: boolean): Promise<string> {
    const said = labels && explicit;
    let entry = byValue.get(value);
    if (!entry) {
      const token = await tokenFor(scope, kind, value, said);
      entry = { kind, value, token, said: said ? [kind] : [] };
      byValue.set(value, entry);
      known.push(entry);
    } else if (said && !entry.said.includes(kind) && hasShapeOf(kind, value)) {
      await tokenFor(scope, kind, value);
      entry.said.push(kind);
    }
    return entry.token;
  }

  async function text(input: string, context = "", labels = true): Promise<string> {
    const matches = findAllIds(input, known, context);
    if (!matches.length) return input;
    let out = "";
    let at = 0;
    for (const match of matches) {
      out += input.slice(at, match.start) + (await tokenOf(match, labels));
      at = match.end;
    }
    return out + input.slice(at);
  }

  async function deep<T>(value: T, labels = true): Promise<T> {
    const before = byValue.size;
    const replace = (each: string, field: string) => text(each, labelFromKey(field), labels);
    const result = await mapStrings(value, replace);
    /*
     * A note may quote a bare number whose label occurs in a sibling field.
     * On first sight, recheck the original payload with the newly learned IDs.
     */
    return (byValue.size === before ? result : await mapStrings(value, replace)) as T;
  }

  return {
    text: (input, context) => text(input, context),
    deep: (value) => deep(value),
    modelWrote: (value) => deep(value, false),
  };
}

export async function tokenizeText(scope: Scope, text: string, context?: string): Promise<string> {
  return (await createTokenizer(scope)).text(text, context);
}

export async function tokenizeDeep<T>(scope: Scope, value: T): Promise<T> {
  return (await createTokenizer(scope)).deep(value);
}
