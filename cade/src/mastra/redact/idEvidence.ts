import {
  ACCOUNT_LABELS,
  ID_LABELS,
  KIND_LABELS,
  MONEY_WORDS,
  NEGATIVE_LABELS,
  NUMBER_WORDS,
  OTHER_FIELD_LABELS,
  POSITIVE_WORDS,
} from "./idLabels";
import { abaChecksumValid, type Reading, type Run, TOKEN_CHAR, valueAt } from "./idText";
import { STATE_CODES } from "./placeWords";

/*
 * The evidence around a number: the labels before it and the few phrases that
 * name it afterwards. One pass finds every label in the text; each number then
 * looks back through the labels near it.
 */

export type LabelClass = keyof typeof KIND_LABELS | "acct" | "id" | "positive";
export type TaxClass = "ssn" | "itin" | "atin" | "ein" | "tin";

export interface Hit {
  cls: LabelClass;
  start: number;
  end: number;
  /* For an account or ID label: where its value would start, and whether a number word came with it. */
  valueAt: number;
  numbered: boolean;
  /* The second of two labels in a row ("SSN and EIN: …"): the next number may be the first one's. */
  shared: boolean;
}

/* Characters before a number that a label must stand within, counted with runs of white space as one. */
const WINDOW = 100;

const escapeRe = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ /g, "\\s+");
const alternation = (words: readonly string[]) =>
  words
    .slice()
    .sort((left, right) => right.length - left.length)
    .map(escapeRe)
    .join("|");

const NUMBER_WORD = `(?:${alternation(NUMBER_WORDS)})`;
const CLASS_OF = new Map<string, LabelClass>([
  ...Object.entries(KIND_LABELS).flatMap(([cls, words]) =>
    words.map((word) => [word, cls as LabelClass] as const),
  ),
  ...POSITIVE_WORDS.map((word) => [word, "positive"] as const),
  ...ACCOUNT_LABELS.map((word) => [word, "acct"] as const),
  ...ID_LABELS.alone.map((word) => [word, "id"] as const),
]);
/* "my policy is 88410227": with no number word eight digits are one. Fewer are what it is worth. */
const POLICY = "policy(?=(?: is)?:? \\d{8}(?![\\d,.]))";
/* A digit may touch a label ("SSN666123456", "ein-987654321"); a letter may not. */
const LABEL_RE = new RegExp(
  `(?<![a-z0-9])(?:((?:${alternation(ID_LABELS.numbered)})\\s*${NUMBER_WORD}|${POLICY})|(${alternation([...CLASS_OF.keys()])}))(?![a-z])`,
  "gi",
);
/*
 * Between a label and its value: a number word, a remark in brackets such as
 * the IRS's "(see instructions)", "is" or a colon, quotes, bold or a table's
 * bar, and up to three line breaks (a form prints the value under its label).
 */
const CONNECT = new RegExp(
  String.raw`(?:\.(?=\s))?[^\S\n]*(?:(${NUMBER_WORD})(?![a-z])\.?[^\S\n]*)?(?:\([^)\d\n]{0,30}\)[^\S\n]*)?(?:(?:is|was)(?![a-z])[^\S\n]*)?[*_"'|]{0,3}[:#=-]?[*_"'|(]{0,3}[^\S\n]*(?:\n[^\S\n]*){0,3}["'(#]?`,
  "iy",
);
/*
 * Or a few words that end by introducing it: "my checking account at Chase is
 * 4455667788", "acct w/ Wells: …". Not when those words, or the ones before an
 * account label, make the sentence about money or about another field ("the
 * balance in checking is 250000", "my checking phone is …").
 */
const LINK = /(?:(?<![a-z])(?:is|was)(?![a-z])|[:=#-])[^\S\n]*/gi;
const LINK_REACH = 30;
/* What ends an introduction: another number, a line, an amount, a sentence. */
const LINK_ENDS = new RegExp(`[\\d\\n$${TOKEN_CHAR}]|[.?!]\\s`);
const OTHER_SUBJECT = new RegExp(
  `(?<![a-z])(?:${alternation([...MONEY_WORDS, ...OTHER_FIELD_LABELS])})(?![a-z])`,
  "i",
);
const NUMBER_WORD_NEXT = new RegExp(`^\\s*${NUMBER_WORD}(?![a-z])`, "i");
const NUMBER_WORD_IN = new RegExp(`(?<![a-z])${NUMBER_WORD}(?![a-z])`, "i");

/*
 * Where the value of the label that ends at `end` starts, and whether a number
 * word stands between them. `isValue` says whether a value stands at a place;
 * a token does too, since it is the label's number.
 * `direct`: no words in between (a field's name).
 */
export function valueAfter(
  src: string,
  end: number,
  direct = false,
  isValue: (at: number) => boolean = (at) => src[at] === TOKEN_CHAR || !!valueAt(src, at),
): { at: number; numbered: boolean } {
  CONNECT.lastIndex = end;
  const connect = CONNECT.exec(src);
  const next = end + (connect?.[0].length ?? 0);
  const numbered = !!connect?.[1];
  if (isValue(next)) return { at: next, numbered };
  if (direct) return { at: -1, numbered };
  const reach = src.slice(end, end + LINK_REACH);
  for (const link of reach.matchAll(LINK)) {
    const gap = reach.slice(0, link.index);
    if (LINK_ENDS.test(gap) || OTHER_SUBJECT.test(gap)) break;
    const at = end + link.index + link[0].length;
    if (isValue(at)) return { at, numbered: numbered || NUMBER_WORD_IN.test(gap) };
  }
  return { at: -1, numbered };
}

/*
 * Whether a label introduces the number at `start`: it stands right before it,
 * or leads to it in a few words. A label in the question a reply answers
 * introduces the reply's first number, unless the sentence ended there ("I have
 * the EIN. What are boxes 1 and 2?") or went on to money.
 */
export function introduces({ src, from }: Reading, hit: Hit, start: number): boolean {
  if (hit.end <= from && from > 0) {
    const rest = src.slice(hit.end, from);
    return !/\d/.test(src.slice(from, start)) && !/[.?!]\s/.test(rest) && !OTHER_SUBJECT.test(rest);
  }
  return valueAfter(src, hit.end, false, (at) => at === start).at === start;
}

/* "Social Security 85123 5277" reads out boxes 3 and 4 of a W-2: without "number" it names an amount too. */
export const namesBox = (src: string, hit: Hit) =>
  /^social/i.test(src.slice(hit.start, hit.end)) &&
  !NUMBER_WORD_NEXT.test(src.slice(hit.end, hit.end + 20));

/* "Routing 011000015 account 4455": a routing number right before the label vouches for a short value. */
const AFTER_ROUTING = /(?<!\d)(\d{9})[\s,;/&|:-]*(?:and\s+)?$/i;

/* The words before a label, back to another number or the line's start. */
const LEAD = new RegExp(`[^\\d\\n${TOKEN_CHAR}]*$`);

export const isTax = (cls: LabelClass | undefined): cls is TaxClass =>
  cls === "ssn" || cls === "itin" || cls === "atin" || cls === "ein" || cls === "tin";

/* What stands between two labels in a row. */
const NEXT_LABEL = /^\s*(?:(?:and|&|[,/|])\s*)?(?:[a-z'\u2019]+\s+){0,3}$/i;

/* A field name is lower-case words; a question from Cade has capitals and punctuation. */
export const fieldLike = (context: string) => /^[a-z0-9 _\-[\]]*$/.test(context);

/* Every label in the text, in order. An account or ID label inside a question is not a label for the reply. */
export function labelHits({ src, from }: Reading, context: string): Hit[] {
  const hits: Hit[] = [];
  const prefixLabels = fieldLike(context);
  for (const match of src.matchAll(LABEL_RE)) {
    const start = match.index;
    const end = start + match[0].length;
    let cls = match[1] ? "id" : CLASS_OF.get(match[0].toLowerCase().replace(/\s+/g, " "));
    if (!cls) continue;
    /* A form's "SSN or EIN" names no kind: it is a TIN, which fits a person and a business. */
    const last = hits.at(-1);
    const between = src.slice(last?.end ?? start, Math.min(start, (last?.end ?? start) + 60));
    const either = isTax(cls) && isTax(last?.cls) && /^\s*(?:or\s*|\/\s*)$/i.test(between);
    if (either) cls = "tin";
    const shared = !!last && last.cls !== "positive" && last.cls !== cls && !either;
    const hit: Hit = {
      cls,
      start,
      end,
      valueAt: -1,
      numbered: !!match[1],
      shared: shared && last.end + between.length === start && NEXT_LABEL.test(between),
    };
    if (cls === "acct" || cls === "id") {
      if (start < from && !prefixLabels) continue;
      const value = valueAfter(src, end, start < from);
      const routing = AFTER_ROUTING.exec(src.slice(Math.max(0, start - 24), start))?.[1];
      hit.numbered ||= value.numbered || (!!routing && abaChecksumValid(routing));
      /* "The interest from savings: 123456" is an amount unless the label says number. */
      const lead =
        LEAD.exec(
          src.slice(Math.max(0, from <= start ? from : 0, start - LINK_REACH), start),
        )?.[0] ?? "";
      const money = cls === "acct" && !hit.numbered && OTHER_SUBJECT.test(lead);
      if (!money) hit.valueAt = value.at;
    }
    hits.push(hit);
  }
  return hits;
}

const within = (src: string, from: number, to: number) =>
  to - from <= WINDOW ||
  (to - from <= 6 * WINDOW && src.slice(from, to).replace(/\s+/g, " ").length <= WINDOW);

export interface Evidence {
  /* The label that is this number's own: the nearest one, with no other whole number in between. */
  own?: Hit;
  /* A tax-ID label somewhere in the window. */
  tax: boolean;
  /* That, or a word such as "spouse". */
  positive: boolean;
}

/* A tax or routing label with another whole number after it belongs to that number, not to this one. */
function digitsBetween(runs: Run[], first: number, labelEnd: number): number {
  let digits = 0;
  for (let at = first - 1; at >= 0 && runs[at].start >= labelEnd && digits < 9; at -= 1) {
    digits += runs[at].token ? 9 : runs[at].end - runs[at].start;
  }
  return digits;
}

/* The evidence before the number whose first run of digits is `runs[first]`. */
export function evidenceBefore({ src, runs }: Reading, hits: Hit[], first: number): Evidence {
  const { start } = runs[first];
  let low = 0;
  let high = hits.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (hits[middle].end <= start) low = middle + 1;
    else high = middle;
  }
  const evidence: Evidence = { tax: false, positive: false };
  let decided = false;
  for (let index = low - 1; index >= 0; index -= 1) {
    const hit = hits[index];
    if (!within(src, hit.start, start)) break;
    if (isTax(hit.cls)) evidence.tax = true;
    if (isTax(hit.cls) || hit.cls === "positive") evidence.positive = true;
    if (decided || hit.cls === "positive") continue;
    if (hit.cls === "acct" || hit.cls === "id") {
      if (hit.valueAt === start) evidence.own = hit;
      decided = hit.valueAt === start;
    } else {
      if (digitsBetween(runs, first, hit.end) < 9) evidence.own = hit;
      decided = true;
    }
  }
  return evidence;
}

const wordAlternation = (words: readonly string[]) =>
  words
    .slice()
    .sort((left, right) => right.length - left.length)
    .map((word) => `(?<![a-z0-9]|(?:this|that|birth)\\s)${escapeRe(word)}`)
    .join("|");

/* A negative label right before the number: "Order #", "Ref:", "confirmation is", "check no.". */
const NEGATIVE_ADJACENT = new RegExp(
  `(?:(?:${wordAlternation(NEGATIVE_LABELS.adjacent)})\\s*(?:${NUMBER_WORD}\\s*)?` +
    `|(?:${wordAlternation(NEGATIVE_LABELS.numbered)})\\s*${NUMBER_WORD}\\s*)(?:(?:is|was)\\s*)?[:#=]?\\s*$`,
  "i",
);
export const negativeBefore = (src: string, start: number) =>
  NEGATIVE_ADJACENT.test(src.slice(Math.max(0, start - 48), start));

/* A phone, ZIP, control or W-2 box label right before the number, quoted or not. */
const OTHER_FIELD = new RegExp(
  `(?<![a-z0-9])(?:${alternation(OTHER_FIELD_LABELS)}|box\\s*(?:\\d+[a-z]?|d)(?: code [a-z])?)` +
    `(?:[ _]*(?:number|no\\.?|num|id))?["']?\\s*(?:is\\s*)?[:#=]?\\s*["']?$`,
  "i",
);
export const otherFieldBefore = (before: string) => OTHER_FIELD.test(before);

/*
 * A ZIP+4 written without its dash stands in an address: a place name, a comma
 * and a state code. "OK, 666123456" and "ID 666123456" have no such form.
 */
const STATE = STATE_CODES.join("|");
const ADDRESS_BEFORE = new RegExp(`[A-Za-z.]\\s*,\\s*(?:${STATE})\\s+$`);
/* "Oakland CA 94606-1234" has none of that comma: a state code alone parts a dashed ZIP+4 from an SSN. */
const STATE_BEFORE = new RegExp(`(?<![A-Za-z])(?:${STATE})\\s+$`);
export const stateBefore = (src: string, start: number) =>
  STATE_BEFORE.test(src.slice(Math.max(0, start - 6), start));
export const addressBefore = (src: string, start: number) =>
  ADDRESS_BEFORE.test(src.slice(Math.max(0, start - 16), start));

/* The SSA's claim-number suffix: "666-47-3826-A", "…-B1", "…A". */
export const claimSuffix = (src: string, end: number) =>
  /^-?(?:[A-Z]{1,2}|[A-Z]\d)(?![A-Za-z0-9])/.test(src.slice(end, end + 4));

/*
 * A written shape is part of a longer identifier only by a code before it or a
 * short number after it: "TXN-123-45-6789", "order-123-45-6789",
 * "123-45-6789-01". A slash, a period, a name in any case or another word beside
 * it is punctuation ("LEO-123-45-6789", "Jane Doe/123-45-6789/1980-01-02").
 */
const CODES = ["pol", "inv", "po", "clm", "doc"];
const CODE_BEFORE = new RegExp(
  `(?<![a-z0-9])(?:${alternation([...NEGATIVE_LABELS.adjacent, ...NEGATIVE_LABELS.numbered, ...CODES])}` +
    /* "S1-", but "Child1-" is a word with a count. */
    `|(?![a-z]{3,}\\d{1,2}-)(?=[a-z]*\\d)[a-z][a-z0-9]*)-$`,
  "i",
);
export const shapeAttached = (src: string, start: number, end: number) =>
  CODE_BEFORE.test(src.slice(Math.max(0, start - 24), start)) ||
  /^-\d{1,3}(?!\d)/.test(src.slice(end, end + 5));

/* Nine bare digits are part of one next to any of these: "orders/123456789", "acme-123456789". */
export function attached(src: string, start: number, end: number): boolean {
  /* A slash after a number only parts the two: "4455667788/021000021". */
  if (/[a-z0-9][-.]$|[a-z]\/$/i.test(src.slice(Math.max(0, start - 2), start))) return true;
  /* "123456789-Jane" is a number and a name. */
  const suffix = /^-[a-z0-9]/i.test(src.slice(end, end + 2));
  const name = /^-[a-z]{2,}(?![a-z0-9])/i.test(src.slice(end, end + 40));
  return suffix && !name && !claimSuffix(src, end);
}

/* "#123456789" with no label before the sign. "ID#…" and "SS #…" are labels. */
export const hashBefore = (src: string, start: number) =>
  src[start - 1] === "#" &&
  !/(?<![a-z])(?:id|ss)\s*#$/i.test(src.slice(Math.max(0, start - 6), start));

/* A number can be named after it appears ("… is my SSN"), but not by a label with its own number ("(EIN 84-…"). */
const TAX_ID_AFTER =
  /^[\s,:-]*(?:(?:is|was)\s+(?:(?:my|the|our|his|her)\s+)?|\(\s*)(ssn|social security|itin|atin|ein|tin|tax id)\b(?![\s:#]*[\d\uE000])/i;
/* The same as a statement, "… is my EIN." or "… (EIN)", not a word on where one stands: "(EIN on form)". */
const SAYS_SO =
  /^[^()]{0,3}(?:(?:is|was)\s|\()[^().,;!?\n]{0,30}?(?:ssn|security|[ia]tin|ein|tin|tax id)(?: number)?\s*(?:[).,;!?\n]|$)/i;
export const saidAfter = (src: string, end: number) => SAYS_SO.test(src.slice(end, end + 48));

export function taxNamedAfter(src: string, end: number): TaxClass | undefined {
  const word = TAX_ID_AFTER.exec(src.slice(end, end + 40))?.[1].toLowerCase();
  if (!word) return undefined;
  if (word === "social security") return "ssn";
  return word === "tax id" ? "tin" : (word as TaxClass);
}

/*
 * A bank label after the number, in a phrase that names it: "011000015 is my
 * routing number", "4455667788 is the checking account", "4455667788,
 * checking", "4455667788 (account number)". Not when the phrase goes on to a
 * money word ("85000 is my checking balance") or to another number ("1200,
 * account number 4455667788").
 */
const MONEY_NEXT = `(?!\\s+(?:account\\s+)?(?:${alternation(MONEY_WORDS)})\\b)`;
const BANK_AFTER = [
  new RegExp(
    `^[\\s,:-]*(?:is|was|=)\\s+(?:(?:my|the|our)\\s+)?(?:[a-z]+\\s+)?(routing|account|acct|checking|savings)\\b${MONEY_NEXT}`,
    "i",
  ),
  /^[\s,:(-]*(routing|account|acct)(?:\s+account)?\s*(?:number|no\b|#)(?!\s*(?:is\s+)?[:#=]?\s*["'[]?[a-z-]*\d)/i,
  new RegExp(`^\\s*,\\s*(?:(?:my|the)\\s+)?(checking|savings)\\b${MONEY_NEXT}`, "i"),
];
export function bankNamedAfter(src: string, end: number): "routing" | "account" | undefined {
  const after = src.slice(end, end + 40);
  for (const re of BANK_AFTER) {
    const label = re.exec(after)?.[1].toLowerCase();
    if (label) return label === "routing" ? "routing" : "account";
  }
  return undefined;
}
