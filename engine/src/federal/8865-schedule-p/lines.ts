/*
 * Schedule P (Form 8865): the printed rows of Parts I to III and the lines of
 * Part IV, from one partnership's Schedule P fact. Pure functions; the
 * resolver stores the result on the copy and the bindings read it.
 */

import { dailyRate, isoDayOf } from "../../currency/rates.js";
import type {
  DirectPercent,
  ForeignPartnershipSchedulePFactValue,
  InterestPercentages,
  ScheduleP6046AEvent,
  ScheduleP6046APerson,
  SchedulePDisposition,
  SchedulePNote,
} from "../../facts/index.js";
import { dollarsFromForeign, formatDollars, roundDollars } from "../../money.js";

/* Each of Parts I to III prints 3 rows (irs-8865-schp-face-2025::sec::face-part-i::b01). */
export const ROWS_PER_PART = 3;
/* Part IV prints 10 lines (irs-8865-schp-face-2025::sec::face-part-iv::b01). */
export const PART_IV_LINES = 10;
/* "enter “See Below” and state the different percentages in Part IV" (irs-8865-inst-2025::sec::part-i-5::b03). */
export const SEE_BELOW = "See Below";

const US_DOLLAR = "USD";

/* Exchange-rate details for a foreign-currency column (c) conversion (26 CFR § 1.6046A-1(f)(2)). */
export interface ExchangeRateUsed {
  currency: string;
  printed: string;
  day: string;
  source: string;
}

/* An amount in whole dollars (with optional rate metadata), or why the engine cannot convert it. */
export type Amount = { dollars: number; rate?: ExchangeRateUsed } | { gap: string };

export interface PrintedRow {
  /* Column (a); undefined when no transferor/transferee applies (withdrawal or proportional change). */
  a: string | undefined;
  b: string;
  c: Amount;
  d: number;
  e: string;
  f: string;
  /* Why this row cannot print cleanly (e.g., a Part III proportional change crossing 10%). */
  rowGap?: string;
}

export interface PrintedTable<Row> {
  rows: Row[];
  /* Why the last printed row is a gap: the list has more rows than the face. */
  overflowGap?: string;
}

export interface SchedulePPrinted {
  part1: PrintedTable<PrintedRow>;
  part2: PrintedTable<PrintedRow>;
  part3: PrintedTable<PrintedRow>;
  part4: PrintedTable<string>;
}

/*
 * "If the information required in a given section exceeds the space provided
 * within that section, attach a separate statement(s)"
 * (irs-8865-inst-2025::sec::specific-instructions::b01). The engine writes no
 * statement: the rows that fit print, and the last row of the face names the gap.
 */
export function printedRows<Row>(list: Row[], capacity: number, table: string): PrintedTable<Row> {
  if (list.length <= capacity) return { rows: list };
  return {
    rows: list.slice(0, capacity - 1),
    overflowGap:
      `${table} has ${list.length} rows; the form has room for ${capacity}, and the rest go on ` +
      "an attached statement (specific-instructions::b01), which the engine does not write.",
  };
}

/* "Name, address, and identification number" of column (a). */
export const personText = (person: ScheduleP6046APerson): string =>
  [person.name, person.address, person.identificationNumber]
    .filter((part) => part !== undefined && part.trim() !== "")
    .join(", ");

/* The four parts of an interest, or undefined when one percentage describes it. */
export function differingParts(percent: DirectPercent): InterestPercentages | undefined {
  if (typeof percent === "number") return undefined;
  const { capital, profits, losses, deductions } = percent;
  const allSame = profits === capital && losses === capital && deductions === capital;
  return allSame ? undefined : percent;
}

const singlePercent = (percent: DirectPercent): number =>
  typeof percent === "number" ? percent : percent.capital;

/* Columns (e) and (f): "15%", or "See Below" when the parts differ (part-i-5::b03). */
export const percentText = (percent: DirectPercent): string =>
  differingParts(percent) === undefined ? `${singlePercent(percent)}%` : SEE_BELOW;

/*
 * DECISION (2026-11-29, by the author, 8865-schedule-p-1): a fair market value
 * stated in a foreign currency converts at the H.10 rate of the date in column
 * (b), not at the yearly average that Form 8865 uses for the partnership's
 * amounts. Text A: "When translating functional currency to U.S. dollars, you
 * must use the method specified in sections 985 through 989", one rate in item
 * G8b (irs-8865-inst-2025::sec::item-g8b-exchange-rate::b01), which the parent
 * form applies to every amount (decision 8865-1). Text B: "Enter the FMV of
 * the interest you acquired in the partnership (measured as of the date of
 * acquisition)" (irs-8865-inst-2025::sec::part-i-5::b02; part-ii-5::b02 and
 * part-iii-4::b01 the same), and rule 10 of docs/rule-decisions.md: an amount
 * with a known date takes that day's rate. The engine follows Text B: the
 * value is the filer's own, measured on one day, not the partnership's books
 * that G8b translates.
 */
export function fairMarketValueInDollars(event: ScheduleP6046AEvent): Amount {
  const currency = event.currency ?? US_DOLLAR;
  if (currency === US_DOLLAR) return { dollars: roundDollars(event.fairMarketValue) };
  const isoDay = isoDayOf(event.date);
  if (isoDay === undefined) {
    return { gap: `The date "${event.date}" is not MM/DD/YYYY: column (c) converts at its rate.` };
  }
  const found = dailyRate(currency, isoDay);
  if (!found.ok) return { gap: `${found.gap} Column (c) converts at the rate of its date.` };
  return {
    dollars: roundDollars(dollarsFromForeign(event.fairMarketValue, found.rate)),
    rate: {
      currency,
      printed: found.printed,
      day: found.day,
      source: found.source,
    },
  };
}

const maxPercent = (percent: DirectPercent): number =>
  typeof percent === "number"
    ? percent
    : Math.max(percent.capital, percent.profits, percent.losses, percent.deductions);

/*
 * 26 CFR § 1.6046A-1(b)(1)(i)-(ii), (b)(7) Ex. 4: a proportional change that
 * crosses the 10% ownership threshold (<10% to >=10%, or >=10% to <10%) is an
 * acquisition (Part I) or disposition (Part II), not a Part III change.
 */
const crossesTenPercentThreshold = (before: DirectPercent, after: DirectPercent): boolean =>
  maxPercent(before) >= 10 !== maxPercent(after) >= 10;

const PART_III_CROSSES_TEN_PERCENT =
  "A proportional interest change that crosses the 10% ownership threshold is a reportable " +
  "acquisition (Part I) or disposition (Part II), not a Part III change (26 CFR " +
  "§ 1.6046A-1(b)(1)(i)-(ii), (b)(7) Ex. 4); move this event to Part I or Part II.";

function printedRow(
  event: ScheduleP6046AEvent,
  columnA: string | undefined,
  rowGap?: string,
): PrintedRow {
  return {
    a: columnA,
    b: event.date,
    c: fairMarketValueInDollars(event),
    d: roundDollars(event.basis),
    e: percentText(event.percentBefore),
    f: percentText(event.percentAfter),
    ...(rowGap === undefined ? {} : { rowGap }),
  };
}

/* Part IV exchange-rate disclosure for a foreign-currency column (c) amount (26 CFR § 1.6046A-1(f)(2)). */
function exchangeRateLine(part: string, row: number, event: ScheduleP6046AEvent): string[] {
  const amount = fairMarketValueInDollars(event);
  if ("gap" in amount || amount.rate === undefined) return [];
  const { currency, printed, source } = amount.rate;
  return [
    `Part ${part}, row ${row}, column (c): converted from ${currency} at ${printed} (${source})`,
  ];
}

const partsText = (parts: InterestPercentages): string =>
  `capital ${parts.capital}%, profits ${parts.profits}%, losses ${parts.losses}%, ` +
  `deductions ${parts.deductions}%`;

/* Part IV lines for columns (e) and (f) of one row that print "See Below". */
function percentLines(part: string, row: number, event: ScheduleP6046AEvent): string[] {
  const columns: Array<["e" | "f", DirectPercent]> = [
    ["e", event.percentBefore],
    ["f", event.percentAfter],
  ];
  return columns.flatMap(([column, percent]) => {
    const parts = differingParts(percent);
    return parts === undefined
      ? []
      : [`Part ${part}, row ${row}, column (${column}): ${partsText(parts)}`];
  });
}

/*
 * "If you recognized gain or loss on the disposition, state the amount of gain
 * or loss in Part IV" (irs-8865-inst-2025::sec::part-ii-5::b02). The line is
 * asked for only when a gain or loss was recognized: a stated 0 (or one that
 * rounds to 0) writes no line, the same as no answer.
 */
function gainLine(row: number, gainOrLoss: number | undefined): string[] {
  if (gainOrLoss === undefined || roundDollars(gainOrLoss) === 0) return [];
  const kind = gainOrLoss > 0 ? "gain" : "loss";
  const amount = formatDollars(Math.abs(gainOrLoss));
  return [`Part II, row ${row}, column (c): ${kind} recognized $${amount} (section 741)`];
}

/* "indicate in Part IV whether a statement is required by Regulations section 1.751-1(a)(3)" (part-ii-5::b01). */
const section751Line = (row: number, required: boolean): string =>
  `Part II, row ${row}: a statement under Regulations section 1.751-1(a)(3) is ` +
  (required ? "required" : "not required");

function dispositionLines(row: number, disposition: SchedulePDisposition): string[] {
  return [
    ...exchangeRateLine("II", row, disposition),
    ...percentLines("II", row, disposition),
    ...gainLine(row, disposition.gainOrLoss),
    section751Line(row, disposition.section751Statement),
  ];
}

/* "Identify the applicable part number and column next to the information" (part-iv-3::b01). */
export function noteLine(note: SchedulePNote): string {
  const row = note.row === undefined ? "" : `, row ${note.row}`;
  const column = note.column === undefined ? "" : `, column (${note.column})`;
  return `Part ${note.part}${row}${column}: ${note.text}`;
}

const notesOf = (notes: SchedulePNote[] | undefined, part: SchedulePNote["part"]): string[] =>
  (notes ?? []).filter((note) => note.part === part).map(noteLine);

/* Every Part IV line, part by part: the rows that print, then the filer's own notes. */
export function partIVLines(
  answers: ForeignPartnershipSchedulePFactValue,
  printed: {
    acquisitions: ScheduleP6046AEvent[];
    dispositions: SchedulePDisposition[];
    changes: ScheduleP6046AEvent[];
  },
): string[] {
  const partI = printed.acquisitions.flatMap((event, index) => [
    ...exchangeRateLine("I", index + 1, event),
    ...percentLines("I", index + 1, event),
  ]);
  const partII = printed.dispositions.flatMap((event, index) => dispositionLines(index + 1, event));
  const partIII = printed.changes.flatMap((event, index) => [
    ...exchangeRateLine("III", index + 1, event),
    ...percentLines("III", index + 1, event),
  ]);
  return [
    ...partI,
    ...notesOf(answers.notes, "I"),
    ...partII,
    ...notesOf(answers.notes, "II"),
    ...partIII,
    ...notesOf(answers.notes, "III"),
  ];
}

/* The whole schedule as it prints. */
export function schedulePPrinted(answers: ForeignPartnershipSchedulePFactValue): SchedulePPrinted {
  const acquisitions = printedRows(answers.acquisitions ?? [], ROWS_PER_PART, "Part I");
  const dispositions = printedRows(answers.dispositions ?? [], ROWS_PER_PART, "Part II");
  const changes = printedRows(answers.changes ?? [], ROWS_PER_PART, "Part III");
  const lines = partIVLines(answers, {
    acquisitions: acquisitions.rows,
    dispositions: dispositions.rows,
    changes: changes.rows,
  });
  return {
    part1: {
      rows: acquisitions.rows.map((row) =>
        printedRow(row, row.from === undefined ? undefined : personText(row.from)),
      ),
      overflowGap: acquisitions.overflowGap,
    },
    part2: {
      // "Unless you disposed of the interest by withdrawing ... enter the name" (part-ii-5::b01).
      rows: dispositions.rows.map((row) =>
        printedRow(
          row,
          row.withdrawal === true || row.to === undefined ? undefined : personText(row.to),
        ),
      ),
      overflowGap: dispositions.overflowGap,
    },
    part3: {
      rows: changes.rows.map((row) =>
        printedRow(
          row,
          row.description,
          crossesTenPercentThreshold(row.percentBefore, row.percentAfter)
            ? PART_III_CROSSES_TEN_PERCENT
            : undefined,
        ),
      ),
      overflowGap: changes.overflowGap,
    },
    part4: printedRows(lines, PART_IV_LINES, "Part IV"),
  };
}
