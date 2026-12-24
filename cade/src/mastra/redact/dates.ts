import { Claims, plainNumber, spelling } from "./idText";

/*
 * What a written date says, in every way a form or a person writes one:
 * 04/12/1982, 4-12-82, 1982-04-12, 04121982, April 12, 1982, 12 Apr 1982, and the
 * three cells of a form. Pure forms: which dates are birth dates, birthDates.ts
 * decides.
 *
 * A date in digits has an order that only its writer knows. U.S. forms put the
 * month first, so 04/12/1982 is April 12, and 13/04/1982 can only be April 13.
 * With periods between them (12.04.1982) people from most other countries write
 * the day first, so that one is read both ways and never settled here.
 */

export interface Day {
  /* None in "April 12". */
  year?: number;
  month: number;
  day: number;
}

export interface WrittenDate {
  start: number;
  end: number;
  /*
   * What it can mean, the reading of a U.S. form first. Two when both numbers
   * could be the month; none when it has a date's form and is no day at all.
   */
  readings: Day[];
  /* Whether the writer said which number is the month, or a U.S. form would. */
  sure: boolean;
  /* Digits that only a birth date's own label makes a date: "04 12 1982", "April 12", "04121982". */
  loose: boolean;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const MONTH =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const monthOf = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;

/* A birth date lies in the past, so "82" is 1982, "15" is 2015, and a year to come is no year. */
const FIRST_YEAR = 1900;
export const thisYear = () => new Date().getFullYear();
const yearOf = (written: string) => {
  const year = Number(written.replace("'", ""));
  if (written.length > 3) return year;
  return year + (year <= thisYear() % 100 ? 2000 : 1900);
};

const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dayOf(year: number | undefined, month: number, day: number): Day[] {
  const leap = year === undefined || (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0));
  const last = month === 2 && !leap ? 28 : DAYS_IN[month - 1];
  const inTime = year === undefined || (year >= FIRST_YEAR && year <= thisYear());
  if (!last || day < 1 || day > last || !inTime) return [];
  return [year === undefined ? { month, day } : { year, month, day }];
}

/* Two numbers and a year, month first as on a U.S. form; day first when only that can be. */
function eitherOrder(left: string, right: string, year: number): Day[] {
  const [first, second] = [Number(left), Number(right)];
  const monthFirst = dayOf(year, first, second);
  return first === second ? monthFirst : [...monthFirst, ...dayOf(year, second, first)];
}

type Read = Pick<WrittenDate, "readings" | "sure" | "loose">;
const said = (readings: Day[], loose = false): Read => ({ readings, sure: true, loose });

/* A dash may join a date to the next: "4/12/1942-11/30/2024". A slash or a period makes both one number. */
const DIGIT_BEFORE = String.raw`(?<!\d|\d[/.,])`;
const DIGIT_AFTER = String.raw`(?!\d|[/.]\d)`;
/* Not the last year of the first date in "4-12-1942-11-30-2024". */
const YEAR_FIRST = String.raw`(?<!(?<!\d|\d-)\d\d?-\d\d?-)(\d{4})`;
const NO_LETTER = "(?<![a-z])";
/* Not the "19" of a year that a scan parts: "04/12/19 82". */
const YEAR = String.raw`(\d{4}|'?\d{2}(?!(?<=19|20) \d{2}(?!\d)))`;
const ORDINAL = "(?:st|nd|rd|th)?";
/* Between a day and its year, or a month and its year. */
const THEN = "(?:,? (?:of |in )?|, ?|[-/ ]{1,3})";
/* The surest first: a later form never takes a part of an earlier one. */
const FORMS: Array<[RegExp, (...groups: string[]) => Read]> = [
  [
    new RegExp(
      String.raw`${DIGIT_BEFORE}${YEAR_FIRST} ?([-/.]) ?(\d{1,2}) ?\2 ?(\d{1,2})${DIGIT_AFTER}`,
      "gi",
    ),
    (year, _, month, day) => said(dayOf(Number(year), Number(month), Number(day))),
  ],
  [
    new RegExp(
      String.raw`${DIGIT_BEFORE}(\d{1,2}) ?([-/.]) ?(\d{1,2}) ?\2 ?${YEAR}${DIGIT_AFTER}`,
      "gi",
    ),
    (left, separator, right, year) => {
      const readings = eitherOrder(left, right, yearOf(year));
      return { readings, sure: separator !== "." || readings.length < 2, loose: false };
    },
  ],
  [
    new RegExp(
      String.raw`${NO_LETTER}(${MONTH})\.?[ -]{0,2}(\d{1,2})${ORDINAL}${THEN}${YEAR}${DIGIT_AFTER}`,
      "gi",
    ),
    (month, day, year) => said(dayOf(yearOf(year), monthOf(month), Number(day))),
  ],
  [
    new RegExp(
      String.raw`${DIGIT_BEFORE}(\d{1,2})${ORDINAL}[ -]{0,2}(?:day )?(?:of )?(${MONTH})\.?${THEN}${YEAR}${DIGIT_AFTER}`,
      "gi",
    ),
    (day, month, year) => said(dayOf(yearOf(year), monthOf(month), Number(day))),
  ],
  [
    new RegExp(
      String.raw`${DIGIT_BEFORE}(\d{4})[- ](${MONTH})\.?[- ](\d{1,2})${DIGIT_AFTER}`,
      "gi",
    ),
    (year, month, day) => said(dayOf(Number(year), monthOf(month), Number(day))),
  ],
  [
    new RegExp(String.raw`${DIGIT_BEFORE}(\d{1,2}) {1,8}(\d{1,2}) {1,8}(\d{4})${DIGIT_AFTER}`, "g"),
    (left, right, year) => said(eitherOrder(left, right, yearOf(year)), true),
  ],
  [
    new RegExp(String.raw`${DIGIT_BEFORE}(\d{2})(\d{2})(\d{2})(\d{2})${DIGIT_AFTER}`, "g"),
    (one, two, three, four) => {
      const yearLast = eitherOrder(one, two, Number(three + four));
      const yearFirst = dayOf(Number(one + two), Number(three), Number(four));
      return said(yearLast.length > 0 ? yearLast : yearFirst, true);
    },
  ],
  [
    new RegExp(
      String.raw`${NO_LETTER}(${MONTH})\.?[ -]{0,2}(\d{1,2})${ORDINAL}(?![a-z\d]|[-/.,]\d)`,
      "gi",
    ),
    (month, day) => said(dayOf(undefined, monthOf(month), Number(day)), true),
  ],
  [
    new RegExp(String.raw`${DIGIT_BEFORE}(\d{1,2})${ORDINAL} ?(?:of )?(${MONTH})(?![a-z])`, "gi"),
    (day, month) => said(dayOf(undefined, monthOf(month), Number(day)), true),
  ],
];

/*
 * A date of a scan that lost a digit or a dash, has one too many, or is parted:
 * "04/12/198", "0412/1982", "04/1 2/1982", "April l2, 1982". It is no day that can
 * be read, and beside its own label a birth date all the same.
 */
const GLYPH = String.raw`[\dOoQDIil|!ZzSsGBbgqAT]`;
const upTo = (most: number) => `${GLYPH}(?: ?${GLYPH}){0,${most - 1}}`;
const MISREAD = new RegExp(
  String.raw`(?<![\p{L}\d$.,/-])(?:${MONTH}\.? ?${upTo(2)},? ?|(?:${upTo(6)} ?[-/.|]{1,2} ?){1,2})` +
    String.raw`${upTo(7)}(?![\p{L}\d/-])`,
  "giu",
);
/* A part of one is no date: "1 2/05/1982" is none in February, "2O15-03-19" none in 2019, "1982-04-1 2" not the first. */
const isPart = (src: string, start: number, end: number) =>
  /[a-z]/i.test((src[start - 1] ?? "") + (src[end] ?? "")) ||
  /(?<!\S)(?:[01]|[12]\d\d?) \d[-/]$/.test(src.slice(Math.max(0, start - 5), start + 2)) ||
  /^-\d \d(?!\S)/.test(src.slice(end - 2, end + 3));

/* The dates in a text, in order. `scanned`: OCR read it, and may have misread a date. */
export function datesIn(src: string, scanned = false): WrittenDate[] {
  const found: WrittenDate[] = [];
  const claims = new Claims(src.length);
  for (const [form, readAs] of FORMS) {
    for (const match of src.matchAll(form)) {
      const start = match.index;
      const end = start + match[0].length;
      if (scanned && isPart(src, start, end)) continue;
      if (claims.take(start, end)) found.push({ start, end, ...readAs(...match.slice(1)) });
    }
  }
  for (const { 0: text, index: start } of scanned ? src.matchAll(MISREAD) : []) {
    const end = start + text.length;
    const digits = text.replace(/\D/g, "").length;
    if (digits > 3 && digits < 10 && claims.take(start, end))
      found.push({ start, end, ...said([], true) });
  }
  return found.sort((left, right) => left.start - right.start);
}

/* The one date that a value is; undefined when it is more or less than a date. */
export function dateOf(value: string): WrittenDate | undefined {
  const plain = plainNumber(value).trim();
  const [date, ...more] = datesIn(plain);
  const whole = date && date.start === 0 && date.end === plain.length && more.length === 0;
  return whole ? date : undefined;
}

export const sameDay = (left: Day, right: Day) =>
  left.year === right.year && left.month === right.month && left.day === right.day;

/* The readings a comparison counts: of a sure date the one a U.S. form means. */
const meant = ({ readings, sure }: WrittenDate) => (sure ? readings.slice(0, 1) : readings);

/* The days a date can be, to compare two spellings; how it is written, when it can't be read. */
export function dayKeys(value: string): string[] {
  const date = dateOf(value);
  if (!date?.readings.length) return [spelling(value)];
  return meant(date).map(({ year, month, day }) => `${year}-${month}-${day}`);
}

/* The year, for a token to show; nothing when none can be read. */
export const yearIn = (value: string) => String(dateOf(value)?.readings[0]?.year ?? "");

/* "13/04/2015", "25.12.82": only its day can stand first. */
const hasDayFirst = (value: string) => {
  const [, first] = /^\s*(\d{1,2}) ?[-/.] ?\d{1,2} ?[-/.]/.exec(value) ?? [];
  return Number(first) > 12 && !!dateOf(value)?.readings.length;
};
/* Whether a value on file is this day and can be no other: "12 April 1982" settles "04/12/1982". */
const settledBy = (day: Day | undefined, held: readonly string[]) =>
  !!day &&
  held.some((value) => {
    const [only, second] = dateOf(value)?.readings ?? [];
    return only && !second && sameDay(only, day);
  });
/* Whether a value on file is a date in digits that still may have been read the wrong way round. */
const isOpen = (value: string, held: readonly string[]) => {
  const readings = dateOf(value)?.readings ?? [];
  return readings.length > 1 && !readings.some((day) => settledBy(day, held));
};

const ASK = "Nothing was done. Ask the taxpayer for";
const IN_WORDS = "with the month as a word";
/*
 * What a birth date's field gets: MM/DD/YYYY, which the engine and every form
 * read. The model cannot see that a date is short of its year or could be read
 * two ways, so it is told here. `held` is every birth date on file: when one of
 * them has its day first for certain (13/04/2015), so may this one, and so may an
 * earlier one that was read month first and is recorded by now.
 */
export function dateForField(value: string, held: readonly string[]): string {
  const date = dateOf(value);
  if (!date?.readings.length)
    throw new Error(`This is no date that can be read. ${ASK} the full date ${IN_WORDS}.`);
  const [first, other] = date.readings;
  const { year, month, day } = first;
  if (!year)
    throw new Error(
      `This date of birth has no year. ${ASK} the full date ${IN_WORDS} and the year.`,
    );
  const doubted = !date.sure || held.some(hasDayFirst) || settledBy(other, held);
  if (other && doubted && !settledBy(first, held))
    throw new Error(
      `This date of birth can be read with its day or its month first. ${ASK} the full date ${IN_WORDS}.`,
    );
  if (hasDayFirst(value) && held.some((each) => isOpen(each, held)))
    throw new Error(
      `This date of birth has its day first, and so may another one on file. ${ASK} every date ` +
        `of birth ${IN_WORDS}, and record each again.`,
    );
  const two = (part: number) => String(part).padStart(2, "0");
  return `${two(month)}/${two(day)}/${year}`;
}
