import { type PlaceholderKind, placeholderPaths } from "@openreturn/engine";
import {
  findAllIds,
  findKnownValues,
  type IdMatch,
  MOST_PASSES,
  type OnPage,
  withTokens,
} from "../redact/find";
import { isIdField, labelFromKey } from "../redact/idFields";
import { KINDS } from "../redact/kinds";
import { Names } from "../redact/tokens";
import { asStr, ensureAppSchema, getAppDb, nowIso, type Scope } from "./appDb";

/*
 * The vault behind local reading: each ID number the model is shown as a token, with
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
const IN_VAULT = `FROM id_vault WHERE filing_id = ?1 AND user_id = ?2`;

async function entriesOf(where: string, args: string[]): Promise<VaultEntry[]> {
  await ensureAppSchema();
  const sql = `SELECT kind, token, value, said ${where} ORDER BY rowid`;
  const res = await getAppDb().execute({ sql, args });
  return res.rows.map((row) => ({
    kind: asStr(row.kind) as PlaceholderKind,
    token: asStr(row.token),
    value: asStr(row.value),
    said: asStr(row.said).split(",").filter(Boolean) as PlaceholderKind[],
  }));
}

export const allValues = (scope: Scope) => entriesOf(IN_VAULT, [scope.filingId, scope.userId]);

/* Only the desktop has one Ask user with a separate local owner for each return. */
let desktopAsk: { userId: string; filings: () => Promise<Scope[]> } | undefined;
export function setDesktopAskFilings(userId: string, filings: () => Promise<Scope[]>): void {
  desktopAsk = { userId, filings };
}

/* A token here may stand for two values. Ask makes its own tokens for this call. */
export async function valuesOfUser(userId: string): Promise<VaultEntry[]> {
  if (desktopAsk?.userId !== userId) return entriesOf("FROM id_vault WHERE user_id = ?", [userId]);
  const scopes = await desktopAsk.filings();
  return (await Promise.all(scopes.map(allValues))).flat();
}

/* SQLite gives no zero byte back, and half an emoji would stop the process. */
const asUtf8 = new TextDecoder("utf-8", { ignoreBOM: true });
const storable = (value: string) =>
  /[\0\ud800-\udfff]/.test(value)
    ? asUtf8.decode(new TextEncoder().encode(value.replaceAll("\0", "\ufffd")))
    : value;

/* A value as a text has it. `said` has the kinds it is called outright: none when its kind is a guess. */
interface Called {
  kind: PlaceholderKind;
  value: string;
  said: PlaceholderKind[];
}

/*
 * A filing's vault as one request sees it. It is read once, and new values go in here,
 * the ones of a whole page in one statement.
 *
 * Another request may put values on file at the same time, and only someone who has
 * seen them all can name one more: "666 47 3826" is [SSN-1b] when "666-47-3826" is
 * [SSN-1]. The vault only grows, so its size tells whether this view is complete. The
 * insert asks for that size itself. Refused, the vault is read again and the values
 * get their names anew.
 */
class VaultView {
  /* A list that is only added to, or replaced: the sweeps keep an index of it. */
  known: VaultEntry[] = [];
  private byValue = new Map<string, VaultEntry>();
  /* Made for the first new value; most requests have none. */
  private names?: Names;
  private last: Promise<unknown> = Promise.resolve();

  private constructor(private readonly scope: Scope) {}

  static async of(scope: Scope): Promise<VaultView> {
    const view = new VaultView(scope);
    await view.load();
    return view;
  }

  private async load() {
    this.known = await allValues(this.scope);
    this.byValue = new Map(this.known.map((entry) => [entry.value, entry]));
    this.names = undefined;
  }

  /*
   * The entry of each value: the one the filing already has for it, of any kind, else a
   * new one. A value that is on file gains the kinds it is called, if its form allows it:
   * "the routing number is 322271627" makes a number first typed bare a routing number too.
   */
  async entriesFor(asWritten: Called[]): Promise<VaultEntry[]> {
    const called = asWritten.map((each) => ({ ...each, value: storable(each.value) }));
    const isKnown = ({ value, said }: Called) => {
      const entry = this.byValue.get(value);
      return !!entry && said.every((kind) => entry.said.includes(kind));
    };
    if (!called.every(isKnown)) {
      /* One at a time: the strings of a payload are read side by side. */
      const adding = this.last.then(() => this.add(called));
      this.last = adding.catch(() => undefined);
      await adding;
    }
    return called.map(({ value }) => this.byValue.get(value)!);
  }

  private async add(called: Called[]): Promise<void> {
    let size = -1;
    for (let news = this.named(called); news.length > 0; news = this.named(called)) {
      /* What refused the last try is in view now, unless it is another owner's row. */
      if (this.known.length === size) {
        throw new Error(`id_vault: no token stored for a ${news[0].kind} value`);
      }
      size = this.known.length;
      if (await this.insert(news)) {
        for (const entry of news) {
          this.known.push(entry);
          this.byValue.set(entry.value, entry);
        }
      } else await this.load();
    }
    await this.addSaid(called);
  }

  /* An entry for each value that has none yet. */
  private named(called: Called[]): VaultEntry[] {
    const news = new Map<string, VaultEntry>();
    for (const { kind, value, said } of called) {
      if (this.byValue.has(value) || news.has(value)) continue;
      this.names ??= new Names(this.known);
      news.set(value, { ...this.names.give(kind, value), value, said: said.slice(0, 1) });
    }
    return [...news.values()];
  }

  private async insert(news: VaultEntry[]): Promise<boolean> {
    const { filingId, userId } = this.scope;
    const rows = news.map((entry) => [entry.kind, entry.token, entry.value, entry.said.join(",")]);
    const { rowsAffected } = await getAppDb().execute({
      sql: `INSERT INTO id_vault (filing_id, user_id, kind, token, value, said, created_at)
            SELECT ?1, ?2, value ->> 0, value ->> 1, value ->> 2, value ->> 3, ?3 FROM json_each(?4)
            WHERE (SELECT count(*) ${IN_VAULT}) = ?5 ON CONFLICT DO NOTHING`,
      args: [filingId, userId, nowIso(), JSON.stringify(rows), this.known.length],
    });
    return rowsAffected === news.length;
  }

  private async addSaid(called: Called[]): Promise<void> {
    const updates = [];
    for (const { value, said } of called) {
      const entry = this.byValue.get(value)!;
      for (const kind of said) {
        if (entry.said.includes(kind) || !KINDS[kind].fits(value)) continue;
        entry.said.push(kind);
        updates.push({
          sql: `UPDATE id_vault SET said = said || CASE WHEN said = '' THEN '' ELSE ',' END || ?3
                WHERE filing_id = ?1 AND user_id = ?2 AND value = ?4
                  AND instr(',' || said || ',', ',' || ?3 || ',') = 0`,
          args: [this.scope.filingId, this.scope.userId, kind, value],
        });
      }
    }
    if (updates.length > 0) await getAppDb().batch(updates, "write");
  }
}

export async function tokenFor(scope: Scope, kind: PlaceholderKind, value: string, said = true) {
  const view = await VaultView.of(scope);
  const [{ token }] = await view.entriesFor([{ kind, value, said: said ? [kind] : [] }]);
  return token;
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
   * The result of `run`, which reads something with this tokenizer, and reads it again
   * as long as that puts new values on file. A label may stand after a value, in another
   * field or on the next page: what was read before it was read without it. It costs
   * a second pass only when a value is new.
   */
  settled<T>(run: () => Promise<T>): Promise<T>;
}

/* Longer strings seldom come twice. */
const SHORT = 500;

export async function createTokenizer(scope: Scope): Promise<Tokenizer> {
  const vault = await VaultView.of(scope);
  /*
   * Strings that hold nothing, with their context, as long as no value is new: one case
   * state has thousands of them, and a conversation replays several.
   */
  const clean = new Set<string>();
  let cleanFor = vault.known.length;

  async function settled<T>(run: () => Promise<T>): Promise<T> {
    for (let pass = 1; ; pass += 1) {
      const before = vault.known.length;
      const result = await run();
      if (vault.known.length === before || pass === MOST_PASSES) return result;
    }
  }

  async function spansOf(matches: IdMatch[], labels = true) {
    const entries = await vault.entriesFor(
      matches.map(({ kind, value, explicit, also }) => ({
        kind,
        value,
        said: labels && explicit ? [kind, ...(also ? [also] : [])] : [],
      })),
    );
    return matches.map(({ start, end }, index) => ({ start, end, token: entries[index].token }));
  }

  async function text(input: string, context = "", labels = true): Promise<string> {
    if (cleanFor !== vault.known.length) clean.clear();
    cleanFor = vault.known.length;
    const key = `${context}\n${input}`;
    if (clean.has(key)) return input;
    const matches = findAllIds(input, vault.known, context);
    if (matches.length > 0) return withTokens(input, await spansOf(matches, labels));
    if (key.length < SHORT) clean.add(key);
    return input;
  }

  async function deep<T>(value: T, labels = true): Promise<T> {
    const replace: Replace = (each, field, numeric) => {
      const label = labelFromKey(field);
      /* A number in some other field is an ID only if the filing holds it. */
      if (numeric && findKnownValues(each, vault.known).length === 0) return each;
      return text(each, label, labels && isIdField(field));
    };
    return (await mapStrings(value, replace)) as T;
  }

  return {
    text: (input, context) => settled(() => text(input, context)),
    spans: (input, page) => spansOf(findAllIds(input, vault.known, "", page)),
    deep: (value) => settled(() => deep(value)),
    modelWrote: (value) => settled(() => deep(value, false)),
    settled,
  };
}
