import { calledByColumn, calledByItem } from "./dateColumns";
import { BIRTH, type Called, labelOf, LISTED, NAME, TIGHT } from "./dateLabels";
import { dateOf, datesIn, type Day, MONTH, sameDay, thisYear, type WrittenDate } from "./dates";
import type { OnPage } from "./find";
import { fieldLike } from "./idEvidence";
import type { Found } from "./idFields";
import type { KnownId, Span } from "./idKnown";
import { asksForBirthDate } from "./idQuestion";
import { type Reading, TOKEN_CHAR } from "./idText";
import type { Kind } from "./kinds";

/*
 * Birth dates. A date by itself says nothing of what it is, and the other dates
 * of a return decide its tax: when a home was bought, a share sold, an asset
 * placed in service, when a person died. So a date is a birth date only when
 * something says so: a label or "born" before it, "is my birthday" after it, the
 * head of its column, the field it is in, or the question it answers. The word
 * nearest to it counts, and a word for another date leaves it readable.
 *
 * Its token shows the year, which is what the questions of a return turn on. The
 * ages themselves are the engine's to work out, from the date in tax_facts: a
 * person born on January 1 is 65 a day earlier than the year alone would say.
 */

/* A label reaches this far, and no further than its sentence. "D.O.B. Emma" and "St. Louis" end none. */
const REACH = 60;
const SENTENCE = /(?<=[\p{L}\d]{3}|\))[.?!]\s+(?=\p{Lu}[^.?!]*$)/u;

interface Before {
  called: Called;
  /* Nothing but the usual words stands between: digits that are no sure date are one. */
  tight?: boolean;
  /* The label stands in another column of the line. */
  apart?: boolean;
}

/* What the words before a date on its line call it. */
function calledBefore(src: string, from: number, date: WrittenDate, dates: WrittenDate[]): Before {
  const line = Math.max(from, src.lastIndexOf("\n", date.start - 1) + 1, date.start - 3 * REACH);
  const lead = src.slice(line, date.start);
  const start = line + lead.search(SENTENCE) + 1;
  const { called, end } = labelOf(src.slice(start, date.start));
  const between = src.slice(start + end, date.start);
  const apart = / {2}/.test(between.trim());
  if (called !== "birth") return { called: between.length > REACH ? undefined : called, apart };
  /* After another date or a token this one is the next of a list, or none of the label's. */
  const last = dates.filter((each) => each.start >= start + end && each.end <= date.start).at(-1);
  const token = src.lastIndexOf(TOKEN_CHAR, date.start - 1) + 1;
  const rest = src.slice(Math.max(start + end, last?.end ?? 0, token), date.start);
  const next = rest.length < between.length;
  if (between.length > 2 * REACH || (next && (/ {2}/.test(rest) || !LISTED.test(rest))))
    return { called: undefined };
  if (!next && between.replace(/\s+/g, " ").length > REACH) return { called: undefined };
  return { called, tight: TIGHT.test(between) || LISTED.test(between), apart };
}

/* "4/12/1982 is my birthday", "04/12/1982 (DOB)", but not "04/12/2025 DOB 5/6/1984". */
const NAMED_AFTER = new RegExp(
  `^,? ?(?:(?:is|was) (?:(?:my|his|her|our|their|the|\\w+['’]s) ){0,2}|[(-] ?)?(?:${BIRTH})` +
    `(?!\\s*(?:is|on|[:=#-])?\\s*(?:\\d|${TOKEN_CHAR}|${MONTH}))`,
  "i",
);

/* Prose breaks its lines anywhere: "… his son Liam (DOB" and the date on the next line. */
function calledByLineAbove(src: string, from: number, { start }: WrittenDate): Called {
  const [, last] =
    /([^\n]*)\n[^\S\n]*["'(]?$/.exec(src.slice(Math.max(from, start - 300), start)) ?? [];
  const phrase = last?.trimEnd().split(/ {2,}/).at(-1) ?? "";
  const { called, end } = labelOf(phrase);
  const label = called === "birth" && TIGHT.test(phrase.slice(end));
  return label && phrase.split(" ").length > 5 ? called : undefined;
}

/* What a field's name, or the question a reply answers, says of a date in it. */
function calledByContext(context: string): Called {
  if (fieldLike(context)) return labelOf(context).called;
  return asksForBirthDate(context) ? "birth" : undefined;
}

/* No text without one of these has a birth label, even in two lines of a column's head. */
const HINT = /d\.?o\.?b|birth|born|b-?day|nacimiento|baby|had (?:an?|our|my|twins) /i;

/* What each date of a reading is called, by the nearest thing that calls it anything. */
function callerIn(reading: Reading, context: string, dates: WrittenDate[], page?: OnPage) {
  const { src, from } = reading;
  const labeled = HINT.test(src);
  /* A page sent again: its columns were read where they stood, and small print shifts them in its text. */
  const readBefore = page && !page.above;
  const said = calledByContext(context);
  return (date: WrittenDate): { called: Called; tight: boolean } => {
    const { called, tight = false, apart } = calledBefore(src, from, date, dates);
    const after = labeled && NAMED_AFTER.test(src.slice(date.end, date.end + 60));
    if (after) return { called: "birth", tight: true };
    if (called === "birth" || (called === "other" && !apart)) return { called, tight };
    const { start: place } = reading.span(date.start, date.end);
    const cells = page?.above && { above: page.above(place), below: page.below?.(place) ?? [] };
    const column = calledByColumn(reading, date, dates, cells);
    const above = readBefore && column === "birth" ? undefined : column;
    const item = labeled ? calledByItem(reading, date, dates) : undefined;
    const next =
      above ??
      item ??
      calledByLineAbove(src, from, date) ??
      (called === "other" ? called : said) ??
      called;
    return { called: next, tight: true };
  };
}

/* As people write it, "my kids Emma 5/6/2015 and Liam (7/8/2018)", or head a list: "Kids: Emma …". A form prints "Child". */
const CHILDREN = new RegExp(
  `(?<!\\p{L})(?:kids?|children|child|(?:step|grand)?(?:son|daughter)s?|baby|twins?|dependents?|(?:Kids|Children|Dependents|Twins)(?=:))(?!\\p{L})` +
    `(?:[\\s,;:&()"/-]|${NAME}|\\d+(?:\\.\\d+)*|(?:and|named|is|are)(?!\\p{L}))+`,
  "gu",
);

/* A baby's birth date can also be the day its coverage began. A date years back is only the birth date. */
const recent = ({ year }: Day) => (year ?? 0) > thisYear() - 3;

/*
 * On a scan the head of a column may be past knowing: "C. pos" for "C. DOB". In a row with a
 * person's name, a date that nothing calls anything is a birth date then, if it is before another
 * date of the row, as when their insurance began, or years back and beside their SSN.
 */
const NUMBERS = /^(?:SSN|ITIN|ATIN|TIN)$/;
function inRowOfPerson({ src, at }: Reading, page: OnPage, dates: WrittenDate[]) {
  const placesOf = (test: (kind: Kind) => boolean) =>
    page.boxed.filter(({ kind }) => test(kind)).map(({ start }) => at(start));
  const names = placesOf((kind) => kind === "NAME");
  const numbers = placesOf((kind) => NUMBERS.test(kind));
  return ({ start, end, readings: [day] }: WrittenDate): boolean => {
    const row = [src.lastIndexOf("\n", start) + 1, end + src.slice(end).search(/\n|$/)];
    const isBeside = (place: number) => place >= row[0] && place < row[1];
    const isBefore = dates.some(
      (each) => isBeside(each.start) && (each.readings[0]?.year ?? 0) > (day?.year ?? Infinity),
    );
    const isBack = !!day?.year && !recent(day) && numbers.some(isBeside);
    return (isBefore || isBack) && names.some(isBeside);
  };
}

export function findBirthDates(reading: Reading, context: string, page?: OnPage): Found[] {
  const { src, from } = reading;
  if (!/\d/.test(src.slice(from))) return [];
  const lists = [...src.matchAll(CHILDREN)].map(({ 0: { length }, index }) => [
    index,
    index + length,
  ]);
  const scan = page?.scanned ? page : undefined;
  if (lists.length === 0 && !scan && !HINT.test(src)) return [];
  const all = datesIn(src, page?.scanned);
  const isOfPerson = scan && inRowOfPerson(reading, scan, all);
  const caller = callerIn(reading, context, all, page);
  const isBirth = (date: WrittenDate) => {
    const { called, tight } = caller(date);
    if (called) return called === "birth" && (tight || !date.loose);
    const { start, end } = date;
    if (isOfPerson?.(date)) return true;
    return !date.loose && lists.some((list) => start >= list[0] && end <= list[1]);
  };
  return all
    .filter((date) => date.start >= from && isBirth(date))
    .map(({ start, end }) => ({ kind: "DOB", start, end, explicit: true }));
}

/* The full birth dates on file. A vault's list only grows, so its index is kept and extended. */
interface DayIndex {
  count: number;
  dates: WrittenDate[];
}
const INDEXES = new WeakMap<ReadonlyArray<KnownId>, DayIndex>();
function daysOf(known: ReadonlyArray<KnownId>): WrittenDate[] {
  const index = INDEXES.get(known) ?? { count: 0, dates: [] };
  INDEXES.set(known, index);
  for (; index.count < known.length; index.count += 1) {
    const { kind, value } = known[index.count];
    const date = kind === "DOB" ? dateOf(value) : undefined;
    if (date?.readings.some((day) => day.year)) index.dates.push(date);
  }
  return index.dates;
}

const CUTOFF = /(?:before|after)\s+$/i;

/*
 * The birth dates on file, in any form, wherever they stand. What the law says of
 * a date is not the person's ("born before January 2, 1961"), and a recent one
 * stays where a word calls it another date.
 */
export function knownBirthDates(
  reading: Reading,
  known: ReadonlyArray<KnownId>,
  context = "",
  page?: OnPage,
): Span[] {
  const held = daysOf(known);
  if (held.length === 0 || !/\d/.test(reading.src.slice(reading.from))) return [];
  const all = datesIn(reading.src);
  const caller = callerIn(reading, context, all, page);
  const isHeld = (date: WrittenDate) => {
    const { readings, start } = date;
    if (start < reading.from || CUTOFF.test(reading.src.slice(Math.max(0, start - 12), start)))
      return false;
    if (readings.length > 0 && recent(readings[0])) {
      const same = held.some((each) => sameDay(each.readings[0], readings[0]));
      return same && !/other|date/.test(caller(date).called ?? "");
    }
    return readings.some((day) =>
      held.some((each) => each.readings.some((one) => sameDay(one, day))),
    );
  };
  return all.filter(isHeld).map(({ start, end }) => ({ start, end, kind: "DOB" }));
}
