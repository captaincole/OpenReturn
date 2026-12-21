import { otherFieldBefore } from "./idEvidence";
import { isNarrative } from "./idFields";
import type { IdKind, IdMatch } from "./idMatcher";
import { normalizeSeparators, read, type Reading, writtenAsAmount } from "./idText";

/*
 * Numbers the filing already holds. Finding a NEW number takes judgment; a
 * number seen before is simply that number, so this sweep has no labels and,
 * for tax IDs, no exceptions:
 *
 * - a tax ID or routing number: its nine digits, however they are separated;
 * - an all-digit account of eight digits or more: the same digits unbroken, or
 *   grouped as it was first written, wherever they stand (inside a file name,
 *   after a dollar sign): that many digits are not an amount by chance, and
 *   redact/outboundCheck.ts stops a request that still holds them;
 * - an all-digit account of six or seven digits: the same, but never inside a
 *   word or where the text writes an amount;
 * - a four- or five-digit account: only in a stored note (it reads like an amount);
 * - an account with letters: the same word, in either case.
 *
 * A number written with separators is also found as the slug the ingest tools
 * make of it for a fact key ("A12/47" as "a12-47").
 *
 * The values are indexed once, so a string costs one pass over its digits
 * however many numbers the vault holds.
 */

export type KnownId = Pick<IdMatch, "kind" | "value">;

interface Index {
  count: number;
  nine: Map<string, IdKind>;
  long: Map<string, { kind: IdKind; spellings: Set<string> }>;
  short: Map<string, IdKind>;
  /* By the value's first run of letters or digits. */
  words: Map<string, Array<{ kind: IdKind; text: string }>>;
}

const spelling = (value: string) => normalizeSeparators(value).replace(/\s+/g, " ").toLowerCase();
/* Account letters matter. A numeric suffix alone is a different account. */
export const compact = (value: string) => spelling(value).replace(/[-./_ ]/g, "");

/* Whether a value is matched again wherever it appears. Four digits alone may be an unrelated amount. */
export function reusable(entry: KnownId): boolean {
  const value = compact(entry.value);
  if (!/^[a-z0-9]+$/.test(value)) return false;
  return /^\d+$/.test(value) ? value.length >= 6 : /\d/.test(value);
}

/* A value as written, and as the ingest tools write it into a fact key ("A12/47" → "a12-47"). */
const spellings = (value: string) =>
  new Set([spelling(value), spelling(value).replace(/[^a-z0-9]+/g, "-")]);

function add(index: Index, { kind, value }: KnownId): void {
  const key = compact(value);
  if (!/^[a-z0-9]+$/.test(key) || !/\d/.test(key)) return;
  if (!/^\d+$/.test(key)) {
    for (const text of spellings(value)) {
      const first = /[a-z0-9]+/.exec(text)?.[0] ?? text;
      index.words.set(first, [...(index.words.get(first) ?? []), { kind, text }]);
    }
  } else if (key.length === 9 && kind !== "ACCT" && kind !== "ID") {
    if (!index.nine.has(key)) index.nine.set(key, kind);
  } else if (key.length >= 6) {
    const entry = index.long.get(key) ?? { kind, spellings: new Set<string>() };
    for (const text of spellings(value)) entry.spellings.add(text);
    index.long.set(key, entry);
  } else if (key.length >= 4 && !index.short.has(key)) {
    index.short.set(key, kind);
  }
}

/* A vault's list only grows, so its index is kept and extended. */
const INDEXES = new WeakMap<ReadonlyArray<KnownId>, Index>();
function indexOf(known: ReadonlyArray<KnownId>): Index {
  let index = INDEXES.get(known);
  if (!index) {
    index = {
      count: 0,
      nine: new Map(),
      long: new Map(),
      short: new Map(),
      words: new Map(),
    };
    INDEXES.set(known, index);
  }
  for (; index.count < known.length; index.count += 1) add(index, known[index.count]);
  return index;
}

export interface Span {
  start: number;
  end: number;
  kind: IdKind;
}

/* Short numbers often also name a form, a line or an amount in a source note. */
const SHORT_NUMBER_LABEL =
  /\b(?:amount|balance|interest|paid|earned|wages|total|form|line|box)\s*(?:is|of|was|:|=)?\s*$/i;
const isWordChar = (char: string | undefined) => !!char && /[A-Za-z0-9_]/.test(char);

/* From this many digits on, a held account is itself wherever it is written. The outbound check uses the same length. */
const SURE_ACCOUNT_DIGITS = 8;

/* An account's digits standing as a number of their own, not inside a word or an amount. */
function accountAt(src: string, start: number, end: number, context: string): boolean {
  if (isWordChar(src[start - 1]) || isWordChar(src[end])) return false;
  if (/\d[.,]$/.test(src.slice(Math.max(0, start - 2), start))) return false;
  if (/^,\d{3}(?!\d)/.test(src.slice(end, end + 5)) || writtenAsAmount(src, start, end))
    return false;
  return !otherFieldBefore(`${context} ${src.slice(Math.max(0, start - 48), start)}`);
}

/* A tax ID or routing number by its digits, however separated; an account as written, where it is not an amount. */
function digitSpans({ src, from, runs }: Reading, index: Index, context: string): Span[] {
  const found: Span[] = [];
  const shortNotes = index.short.size > 0 && isNarrative(context);
  for (let first = 0; first < runs.length; first += 1) {
    const { start } = runs[first];
    if (start < from) continue;
    let digits = "";
    for (let last = first; last < runs.length && last - first < 9; last += 1) {
      if (last > first && runs[last].gap === "") break;
      const { end } = runs[last];
      digits += src.slice(runs[last].start, end);
      if (digits.length > 22) break;
      const alone = last === first;
      let kind = digits.length === 9 ? index.nine.get(digits) : undefined;
      const account = kind ? undefined : index.long.get(digits);
      const written = alone || account?.spellings.has(spelling(src.slice(start, end)));
      const sure = digits.length >= SURE_ACCOUNT_DIGITS;
      if (account && written && (sure || accountAt(src, start, end, context))) kind = account.kind;
      if (!kind && shortNotes && alone && digits.length <= 5) {
        const label = SHORT_NUMBER_LABEL.test(src.slice(Math.max(0, start - 24), start));
        if (!label && accountAt(src, start, end, context)) kind = index.short.get(digits);
      }
      if (!kind) continue;
      found.push({ start, end, kind });
      first = last;
      break;
    }
  }
  return found;
}

/* An account with letters: the same word again, in either case. */
function wordSpans({ src, from }: Reading, index: Index): Span[] {
  const found: Span[] = [];
  for (const atom of src.matchAll(/[a-z0-9]+/gi)) {
    if (atom.index < from) continue;
    for (const { kind, text } of index.words.get(atom[0].toLowerCase()) ?? []) {
      const end = atom.index + text.length;
      const same = src.slice(atom.index, end).toLowerCase() === text;
      if (same && !/[a-z0-9]/i.test(src[end] ?? "")) found.push({ start: atom.index, end, kind });
    }
  }
  return found;
}

export function knownSpans(reading: Reading, known: ReadonlyArray<KnownId>, context = ""): Span[] {
  const index = indexOf(known);
  const digits = index.nine.size + index.long.size + index.short.size > 0;
  return [
    ...(digits ? digitSpans(reading, index, context) : []),
    ...(index.words.size > 0 ? wordSpans(reading, index) : []),
  ];
}

/*
 * Where numbers already in the vault appear in `text`, with the kind they were
 * kept as. `context` is the field the text came from.
 */
export function findKnownValues(text: string, known: ReadonlyArray<KnownId>, context = ""): Span[] {
  if (known.length === 0 || !/[\d\uFF10-\uFF19]/.test(text)) return [];
  const reading = read(text);
  return knownSpans(reading, known, context)
    .map(({ start, end, kind }) => ({ ...reading.span(start, end), kind }))
    .sort((left, right) => left.start - right.start);
}
