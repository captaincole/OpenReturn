import type { Scope } from "../db/appDb";
import { allValues } from "../db/idVault";

/*
 * The last look at a request before it leaves for the model. The tokenizer has
 * already replaced every ID number it found, and this check does not find any:
 * it takes the numbers the filing's vault holds and confirms each is gone. It
 * shares no code with the matcher on purpose, so a fault there cannot hide here
 * too. A number that is still in the request means such a fault, and the request
 * is stopped instead of sent.
 *
 * It looks only for numbers that can be nothing else, and picks them by their
 * digits, not by the kind the vault filed them under (a kind is a label, and a
 * label can be wrong):
 *
 * - an all-digit number of nine digits or more (a tax ID, a routing number, an
 *   account, a phone number with or without its 1): the digits, of any script,
 *   however they are separated;
 * - one of eight digits: run together;
 * - an email address, in either case;
 * - a birth date of some years back, written with its whole year. A baby's can
 *   also be the day its coverage began, and the tax law names dates of its own
 *   ("born before January 2, 1961").
 *
 * A shorter account can equal an amount, and stopping a turn over an amount
 * would be a fault of its own.
 *
 * And it looks for words that are no chance together: a street with its house
 * number, as it was first written, and two names side by side, "Dana Whitfield" or
 * "WHITFIELD, DANA R", both with a capital. One name can be an ordinary word.
 */

/* What the check reads of a vault entry. The kind of a contact was said, or is its form. */
interface HeldValue {
  value: string;
  kind?: string;
}
/* How many of them stand in a text. */
type Check = (text: string) => number;

/* The end of a line is a space. Two columns with a wide gap between them are no street. */
const small = (text: string) => text.toLowerCase().replace(/(?<![ \t])[ \t]*\n[ \t]*/g, " ");
/* How many of the streets on file stand in a text, in capitals or not. */
function streetsIn(held: ReadonlyArray<HeldValue>): Check | undefined {
  const streets = held
    .map(({ value }) => small(value))
    .filter((value) => /^\d{1,6}[a-z]? .*\p{L}{3,}.* \p{L}{2,}$/u.test(value));
  if (streets.length === 0) return undefined;
  return (text) => {
    const plain = ` ${small(text)} `;
    return streets.filter((street) => {
      const at = plain.indexOf(street);
      const beside = at < 0 ? "" : plain[at - 1] + plain[at + street.length];
      return at >= 0 && !/[\p{L}\d]/u.test(beside);
    }).length;
  };
}

/* A name, and the one right after it, with a comma or an initial between them. */
const LETTER = "[\\p{L}\\p{M}'\u2019-]";
const NAME_PAIR = new RegExp(
  `(?<!${LETTER})(\\p{Lu}${LETTER}+)(?:,? |,? \\p{Lu}\\.? )(?=(\\p{Lu}${LETTER}+)(?!${LETTER}))(?!\\S+ \\d)`,
  "gu",
);
/* At the start of a question these are verbs: "Will Dana file?" */
const NO_NAME = new Set(["will", "may"]);

/* How many pairs of names from `held` stand side by side in a text. */
function namePairsIn(held: ReadonlyArray<HeldValue>): Check | undefined {
  const names = new Set(
    held
      .filter(({ kind, value }) => kind === "NAME" && value.length > 2)
      .map(({ value }) => value.toLowerCase())
      .filter((name) => !NO_NAME.has(name)),
  );
  if (names.size < 2) return undefined;
  const isUpper = (word: string) => word === word.toUpperCase();
  return (text) =>
    [...text.matchAll(NAME_PAIR)].filter(
      ([, left, right]) =>
        left !== right &&
        isUpper(left) === isUpper(right) &&
        names.has(left.toLowerCase()) &&
        names.has(right.toLowerCase()),
    ).length;
}

export class OutboundIdError extends Error {
  constructor(readonly count: number) {
    super(
      `The request to the model was stopped and nothing was sent: a value on file was ` +
        `still in it after redaction (${count} found). This is a fault in REDACT_IDS, not in ` +
        `what you typed. Please report it.`,
    );
    this.name = "OutboundIdError";
  }
}

const MONTHS =
  "january february march april may june july august september october november december".split(
    " ",
  );
const MONTH = MONTHS.map((name) => `${name.slice(0, 3)}(?:${name.slice(3)})?`).join("|");
const FULL_DATE = new RegExp(
  String.raw`(?<![a-z\d]|\d[-/.,]|(?:before|after)\s{1,5})(?:(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})` +
    String.raw`|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})` +
    String.raw`|(${MONTH})\.? (\d{1,2}),? (\d{4})|(\d{1,2}) (${MONTH})\.?,? (\d{4}))(?!\d|[-/.]\d)`,
  "gi",
);
const monthOf = (name: string) =>
  MONTHS.findIndex((month) => month.startsWith(name.toLowerCase())) + 1;
/* Each full date in a text as year-month-day, with the month first where only digits stand. */
const datesOf = (text: string) =>
  [...text.matchAll(FULL_DATE)].map(([, y1, m1, d1, m2, d2, y2, m3, d3, y3, d4, m4, y4]) => {
    const year = Number(y1 ?? y2 ?? y3 ?? y4);
    const month = m1 ?? m2 ?? monthOf(m3 ?? m4);
    return { year, key: `${year}-${Number(month)}-${Number(d1 ?? d2 ?? d3 ?? d4)}` };
  });

/* Counts the email addresses and birth dates on file in a text; undefined when none are. */
function contactsIn(held: ReadonlyArray<HeldValue>): Check | undefined {
  const addresses = new Set<string>();
  const births = new Set<string>();
  const lastYear = new Date().getFullYear() - 3;
  for (const { kind, value } of held) {
    if (kind === "EMAIL") addresses.add(value.replace(/\s/g, "").toLowerCase());
    const born = kind === "DOB" ? datesOf(value) : [];
    for (const { year, key } of born) if (year <= lastYear) births.add(key);
  }
  if (addresses.size + births.size === 0) return undefined;
  return (text) => {
    const lower = text.includes("@") ? text.toLowerCase() : "";
    return (
      [...addresses].filter((address) => lower.includes(address)).length +
      (births.size > 0 ? datesOf(text).filter(({ key }) => births.has(key)).length : 0)
    );
  };
}

/* How far a digit of any script is from its zero: each script has its ten in a row. */
function digitValue(digit: string): number {
  let value = 0;
  while (/\p{Nd}/u.test(String.fromCodePoint(digit.codePointAt(0)! - value - 1))) value += 1;
  return value % 10;
}
const plainDigits = (run: string) => (/^\d+$/.test(run) ? run : [...run].map(digitValue).join(""));
const runsIn = (text: string) => (text.match(/\p{Nd}+/gu) ?? []).map(plainDigits);

/* Eight digits or more with little between them. A comma parts two values or belongs to an amount. */
const MANY_DIGITS = /\p{Nd}(?:[^\p{L}\p{Nd},]{0,5}\p{Nd}){7,}/gu;

/* Tax IDs, routing numbers, accounts and phone numbers, by their digits alone. */
function numbersIn(held: ReadonlyArray<HeldValue>): Check | undefined {
  const numbers = new Set<string>();
  for (const { kind, value } of held) {
    /* "04121982" typed for a birth date: eight digits that may be an amount. A ZIP code is on many lines. */
    if (kind === "DOB" || kind === "ZIP") continue;
    const isPhone = kind === "PHONE";
    /* After a phone number may stand its extension. */
    const written = isPhone ? value.split(/\p{L}/u)[0] : value;
    const digits = runsIn(written)
      .join("")
      .replace(isPhone ? /^1(?=\d{10}$)/ : "", "");
    /* With a letter it may be a word, and with a star it is no whole number. */
    if (/[\p{L}*\u2022\u25cf]/u.test(written) || digits.length < (isPhone ? 9 : 8)) continue;
    numbers.add(digits);
    if (isPhone) numbers.add(`1${digits}`);
  }
  if (numbers.size === 0) return undefined;
  const longest = Math.max(...[...numbers].map((number) => number.length));
  return (text) => {
    let count = 0;
    for (const [many] of text.matchAll(MANY_DIGITS)) {
      const runs = runsIn(many);
      for (let first = 0; first < runs.length; first += 1) {
        let digits = "";
        for (let last = first; last < runs.length && digits.length < longest; last += 1) {
          digits += runs[last];
          if (!numbers.has(digits) || (last > first && digits.length < 9)) continue;
          count += 1;
          first = last;
          break;
        }
      }
    }
    return count;
  };
}

/* What each looks for in a filing's values; nothing to look for, no check. */
const CHECKS = [numbersIn, contactsIn, streetsIn, namePairsIn];

/* How many times a value from `held` is written out under `request`, in any string, key or number. */
export function heldIdsIn(request: unknown, held: ReadonlyArray<HeldValue>): number {
  const checks = CHECKS.flatMap((checkFor) => checkFor(held) ?? []);
  if (checks.length === 0) return 0;
  const inText = (text: string) => checks.reduce((sum, check) => sum + check(text), 0);
  const under = (value: unknown): number => {
    if (typeof value === "string") return inText(value);
    /* A provider is sent a number as its digits. */
    if (typeof value === "number") return inText(String(value));
    if (Array.isArray(value)) return value.reduce<number>((sum, item) => sum + under(item), 0);
    /* File bytes are not text; redact/attachments.ts withholds files before this. */
    if (value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return 0;
    return Object.entries(value).reduce((sum, [key, item]) => sum + inText(key) + under(item), 0);
  };
  return under(request);
}

/*
 * Throws when a value that is on file is still in the request. The
 * count goes straight to the console: with REDACT_IDS on, the logger withholds
 * every message it is given, and an operator has to be able to see that this
 * happened. The line holds the count and nothing from the request.
 */
export function stopIfHeld(request: unknown, held: ReadonlyArray<HeldValue>): void {
  const count = heldIdsIn(request, held);
  if (count === 0) return;
  console.error(
    `[id-redactor] request stopped before the model: ${count} value(s) on file still in it`,
  );
  throw new OutboundIdError(count);
}

/* The same with what the filing's vault holds. */
export const stopIfHeldIdsRemain = async (request: unknown, scope: Scope) =>
  stopIfHeld(request, await allValues(scope));
