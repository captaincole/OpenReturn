import { BIRTH, type Called, labelOf, labelsIn, ROW } from "./dateLabels";
import { datesIn, type WrittenDate } from "./dates";
import { TOKEN_CHAR } from "./idText";

/*
 * What the print over and under a date calls it, where the text keeps its columns
 * or a page says what stands there. A table of people has the label of its birth
 * dates once, at the head of the column, beside the dates of their coverage.
 */

const WORD = /[a-z]{2}/i;
/* "(mm/dd/yyyy)": how to write a date, and no word of its label. */
const PATTERN = /^[\W\d]*(?:(?:mm?|dd?|yy|yyyy|month|day|year)(?![a-z])[\W\d]*)+$/i;
const LONGEST_HEAD = 80;
/* A head of two or three lines: "Covered individual" over "date of birth". */
const HEAD_LINES = 3;

/* The stretch of its line that a date stands in, up to a wide gap on either side. */
interface Cell {
  start: number;
  end: number;
}
/* How far a cell is looked at: what is longer is prose. */
const REACH = 60;
function cellOf(src: string, from: number, { start, end }: WrittenDate): Cell {
  const before = src
    .slice(Math.max(from, start - REACH), start)
    .split(/\n| {2}/)
    .at(-1)!;
  const [after] = src.slice(end, end + REACH).split(/\n| {2}/);
  return { start: start - before.length, end: end + after.length };
}

/* A label as a head prints it: words, not a value, and no line of prose. */
const isHead = (cell: string) =>
  WORD.test(cell) && !PATTERN.test(cell) && datesIn(cell).length === 0;

/*
 * The head of a date's column: the first text above it that is no date, number,
 * token or pattern itself. `cells` is what stands above, line by line, and
 * undefined where a line has nothing there.
 */
function calledAbove(
  cells: Iterable<string | undefined>,
  { index, count }: { index: number; count: number },
): Called {
  const head: string[] = [];
  for (const cell of cells) {
    if (cell === undefined || !isHead(cell)) {
      if (head.length > 0) return undefined;
      continue;
    }
    if (cell.length > LONGEST_HEAD) return undefined;
    head.unshift(cell);
    const called = labelsIn(head.join(" "));
    /* One space between the columns: the first date is the first label's. */
    if (count > 1 && called.length === count) return called[index];
    if (called.length > 0) return labelOf(head.join(" ")).called;
    if (head.length === HEAD_LINES) return undefined;
  }
  return undefined;
}

const LINES_UP = 60;
/* What stands above a place in a text that keeps its columns, by the characters it spans. */
function* cellsAbove(src: string, from: number, start: number, end: number) {
  let lineStart = src.lastIndexOf("\n", start - 1) + 1;
  const [left, right] = [start - lineStart, end - lineStart];
  for (let up = 0; up < LINES_UP && lineStart > from; up += 1) {
    const lineEnd = lineStart - 1;
    lineStart = Math.max(from, src.lastIndexOf("\n", lineEnd - 1) + 1);
    let best: string | undefined;
    let most = 0;
    /* A long line is prose, or a paste with no lines. */
    const line = lineEnd - lineStart > 1000 ? "" : src.slice(lineStart, lineEnd);
    for (const { 0: text, index } of line.matchAll(/\S+(?: \S+)*/g)) {
      const shared = Math.min(right, index + text.length) - Math.max(left, index);
      if (shared > most) [best, most] = [text, shared];
    }
    yield best;
  }
}

const LONGEST_LIST = 600;
/*
 * "The kids' birthdays:" over a list, which may have two on a line. Only a line
 * with a colon at its end, one label and no columns heads a list.
 */
function calledByListHead(src: string, from: number, start: number): Called {
  const lines = src.slice(Math.max(from, start - LONGEST_LIST), start).split("\n");
  if (/\S/.test(lines.pop()!)) return undefined;
  const head = lines.reverse().find((line) => /\S/.test(line) && datesIn(line).length === 0);
  if (!head || head.length > LONGEST_HEAD || !/\S:\s*$/.test(head) || / {2}/.test(head.trim()))
    return undefined;
  const [called, more] = labelsIn(head);
  return more ? undefined : called;
}

/*
 * What a date's column calls it, by its head or, where a line for writing on has
 * its label under it ("Date of birth" beneath the date), by that. `above` and
 * `below` are the cells of the page; a text alone has only what stands above.
 */
export function calledByColumn(
  { src, from }: { src: string; from: number },
  date: WrittenDate,
  dates: WrittenDate[],
  page?: { above: Iterable<string | undefined>; below: Iterable<string | undefined> },
): Called {
  const { start, end } = cellOf(src, from, date);
  /* A date alone in its cell or beside a name and numbers; one among other words is prose. */
  if (!ROW.test(src.slice(start, date.start)) || !ROW.test(src.slice(date.end, end))) return;
  const row = dates.filter((each) => each.start >= start && each.end <= end);
  const place = { index: row.indexOf(date), count: row.length };
  const above = page?.above ?? cellsAbove(src, from, date.start, date.end);
  return (
    calledAbove(above, place) ??
    calledByListHead(src, from, start) ??
    (page && calledBelow(src, page.below, date, dates))
  );
}

/* A label with no date of its own: none stands beside it or in the line after it. */
function calledBelow(
  src: string,
  below: Iterable<string | undefined>,
  { end }: WrittenDate,
  dates: WrittenDate[],
): Called {
  const [label] = below;
  if (label === undefined || label.length > LONGEST_HEAD || !isHead(label)) return undefined;
  if (labelOf(label).called !== "birth") return undefined;
  const [own = "", ...lines] = src.slice(end).split(/\n+/);
  const until = end + own.length + lines.slice(0, 2).join("\n\n").length + 1;
  const taken = dates.some((each) => each.start > end + own.length && each.start < until);
  return taken ? undefined : "birth";
}

/* An item of a form that asks for a birth date: its number, whose it is, and the label. */
const ITEM = new RegExp(`^(?:[\\w'\u2019/]+ +){0,3}(?:${BIRTH})`, "i");
const NUMBERED = /^\s*(?:\d{1,2}(?: ?[a-z])?|[a-z])[.)]? +/i;
const isBirthItem = (text: string) => {
  const [name] = text
    .replace(NUMBERED, "")
    .trim()
    .split(/[(:]|\.(?:\s|$)| {2}/, 1);
  return ITEM.test(name) && labelsIn(name).length === 1;
};
const APART = /(?:^| {2})$/;
/* What stands in a row of values: dates and tokens, and the marks between them. */
const VALUES = new RegExp(`^[\\s${TOKEN_CHAR}*_()|.\u00B7-]*$`);
const LONGEST_LINE = 1000;
/* How far right of its label's end the last value of a row may start. */
const BESIDE = 20;

/* The item whose values fill a line of their own: "8 Date of birth (mm/dd/yyyy). If born …" in one line or two. */
function isUnderItem(above: string[]): boolean {
  for (const text of above.slice(0, 3)) {
    const isText = !/\S {2}/.test(text.replace(NUMBERED, "").trim()) && !text.includes(TOKEN_CHAR);
    if (!isText || datesIn(text).length > 0) return false;
    if (isBirthItem(text)) return true;
    if (NUMBERED.test(text)) return false;
  }
  return false;
}

/*
 * What the item of a form that a date fills in calls it. The values stand apart
 * from the label, after what it says of how to fill it in: at the end of its line,
 * in a row of one person each, in the line under it, or right of a label that ends
 * the line above ("Apartment number  Date of birth").
 */
export function calledByItem(
  { src, from }: { src: string; from: number },
  { start, end }: WrittenDate,
  dates: WrittenDate[],
): Called {
  const lineStart = Math.max(from, src.lastIndexOf("\n", start - 1) + 1);
  const lineEnd = src.indexOf("\n", end) < 0 ? src.length : src.indexOf("\n", end);
  if (lineEnd - lineStart > LONGEST_LINE || !APART.test(src.slice(lineStart, start)))
    return undefined;
  let line = src.slice(lineStart, lineEnd);
  for (const each of dates) {
    if (each.start < lineStart || each.end > lineEnd) continue;
    const blank = TOKEN_CHAR.repeat(each.end - each.start);
    line = line.slice(0, each.start - lineStart) + blank + line.slice(each.end - lineStart);
  }
  const above = src
    .slice(Math.max(from, lineStart - LONGEST_LINE), lineStart)
    .split("\n")
    .filter((text) => /\S/.test(text))
    .reverse();
  const lead = line.slice(0, line.indexOf(TOKEN_CHAR));
  if (APART.test(lead) && VALUES.test(line.slice(lead.length))) {
    if (/\S/.test(lead) ? isBirthItem(lead) : isUnderItem(above)) return "birth";
  }
  const label = above[0]?.trimEnd() ?? "";
  const beside = start - lineStart - label.length;
  const last = end === lineEnd || !/\S/.test(src.slice(end, lineEnd));
  const isLast = last && beside > -(end - start) && beside < BESIDE;
  return isLast && isBirthItem(label.split(/ {2,}/).at(-1)!) ? "birth" : undefined;
}
