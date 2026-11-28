/*
 * Form 8997 (2025), pure arithmetic: the rows of each part from the investment
 * facts, and the totals of lines 1 and 2. Every rule cites its block in
 * irs-8997-form-2025 (the form and its instructions in one document).
 */

import {
  isIsoDate,
  isQofGainAmounts,
  QOF_ORIGIN_CODES,
  type QofEventValue,
  type QofGainAmounts,
  type QofInvestmentFactValue,
} from "../../facts/index.js";
import { roundDollars, sumOrBlank } from "../../money.js";

/* The 2025 form: Part I is the start of 2025, Part IV its end (part-i::b01, part-iv::b01). */
export const TAX_YEAR = 2025;

/*
 * Each part prints five rows (face-part-i::b01 to face-part-iv::b01). More go on
 * a continuation sheet, whose totals are line 1 of the part (part-iv::b02,
 * "Additional Investments").
 */
export const ROWS_PRINTED = 5;

/* Part III's basis adjustment rows: column (c) text and column (d) code (part-iii::b02). */
export const BASIS_ADJUSTMENT_ROWS = {
  "5_year": { description: "Adjustment to basis 5-year", code: "G" },
  "7_year": { description: "Adjustment to basis 7-year", code: "H" },
} as const;

/* One printed row: columns (a) to (f). Amounts in whole dollars; blank when the column is empty. */
export interface QofRow {
  qofEin: string;
  /* Column (b), YYYY-MM-DD. */
  date: string;
  description: string;
  specialGainCode?: string;
  shortTerm?: number;
  longTerm?: number;
  /* Part IV only: the year-end amount is not stated yet, so the row and the totals wait. */
  waits?: boolean;
}

export interface GainColumns {
  shortTerm?: number;
  longTerm?: number;
}

export interface QofPart {
  rows: QofRow[];
  /* "Enter the totals, if any, from continuation sheet": the rows after the fifth. */
  line1: GainColumns;
  /* "Enter the totals from columns (e) and (f)": every row, the continuation sheet's too. */
  line2: GainColumns;
}

export interface Form8997Lines {
  partI: QofPart;
  partII: QofPart;
  partIII: QofPart;
  partIV: QofPart;
  /* An event of the year disposed of an investment (Schedule D's question). */
  disposed: boolean;
  /* The Part III box: a disposition with no Form 1099-B from the fund or another third party. */
  dispositionWithout1099B: boolean;
  /* What the Form 8949 rows carry: the code Z deferrals and the code Y inclusions, whole dollars. */
  form8949: { deferred: GainColumns; included: GainColumns };
}

export interface QofInvestment {
  key: string;
  value: QofInvestmentFactValue;
  /* The stated deferred gain at the end of the year (qofYearEndGainKeyOf); absent: not stated. */
  yearEnd?: QofGainAmounts;
}

/* A row before rounding: the totals add with cents and round once (CLAUDE.md, rounding). */
type RawRow = Omit<QofRow, "shortTerm" | "longTerm"> & GainColumns;

const yearOf = (isoDate: string): number => Number(isoDate.slice(0, 4));

const eventsOf = (investment: QofInvestment): QofEventValue[] => investment.value.events ?? [];

function columnTotal(rows: readonly RawRow[], column: keyof GainColumns): number | undefined {
  if (rows.some((row) => row.waits === true)) return undefined;
  return roundDollars(sumOrBlank(...rows.map((row) => row[column])));
}

const totalsOf = (rows: readonly RawRow[]): GainColumns => ({
  shortTerm: columnTotal(rows, "shortTerm"),
  longTerm: columnTotal(rows, "longTerm"),
});

export function partOf(rows: readonly RawRow[]): QofPart {
  return {
    rows: rows.map((row) => ({
      ...row,
      shortTerm: roundDollars(row.shortTerm),
      longTerm: roundDollars(row.longTerm),
    })),
    line1: totalsOf(rows.slice(ROWS_PRINTED)),
    line2: totalsOf(rows),
  };
}

/* Parts I, II and IV: one row per investment, with the gain the part asks for. */
function holdingRow(investment: QofInvestment, gain: GainColumns, waits = false): RawRow {
  const { value } = investment;
  return {
    qofEin: value.qofEin,
    date: value.dateAcquired,
    description: value.description,
    specialGainCode: value.specialGainCode,
    ...(waits ? {} : { shortTerm: gain.shortTerm, longTerm: gain.longTerm }),
    ...(waits && { waits: true }),
  };
}

/*
 * Part III (part-iii::b01, b02): a row for each event, then a row for its basis
 * adjustment. An exception leaves columns (d) to (f) blank. Rows in date order.
 *
 * DECISION (2026-11-28, by the author): line 2 adds the basis adjustment rows.
 * Text A, the instructions and the face: "report the amount of the adjustment in
 * the appropriate column (either (e) or (f))" (irs-8997-form-2025::sec::part-iii::b02),
 * and line 2, "Enter the totals from columns (e) and (f)" (face-part-iii::b01).
 * Text B, the column heading: "Amount of previously deferred ... gain now included
 * in taxable income" (face-part-iii::b01); a basis increase is not included gain
 * (26 U.S.C. 1400Z-2(b)(2)(A), (B)(iii), (iv)). The engine follows the form's
 * arithmetic (Text A) on line 2, and the Form 8949 code Y amount (form8949Amounts)
 * leaves the adjustment rows out. Reason: the form's arithmetic wins over a
 * sentence that breaks it (docs/rule-decisions.md).
 */
function eventRows(investment: QofInvestment): Array<RawRow & { order: string }> {
  const { value } = investment;
  return eventsOf(investment).flatMap((event) => {
    const main = {
      order: event.date,
      qofEin: value.qofEin,
      date: event.date,
      description: event.description,
      ...(event.includedGain && {
        specialGainCode: value.specialGainCode,
        shortTerm: event.includedGain.shortTerm,
        longTerm: event.includedGain.longTerm,
      }),
    };
    if (event.basisAdjustment === undefined) return [main];
    const adjustment = BASIS_ADJUSTMENT_ROWS[event.basisAdjustment.holdingPeriod];
    return [
      main,
      {
        order: event.date,
        qofEin: value.qofEin,
        date: event.date,
        description: adjustment.description,
        specialGainCode: adjustment.code,
        shortTerm: event.basisAdjustment.amount.shortTerm,
        longTerm: event.basisAdjustment.amount.longTerm,
      },
    ];
  });
}

/*
 * Part IV (part-iv::b01): each investment still held at the end of the year.
 * With no event the deferred gain did not change; after an event the taxpayer
 * states what remains, and the row waits for it. A continuation of another
 * fund's investment prints "Formerly" and that fund's EIN in column (c).
 */
function yearEndRow(investment: QofInvestment): RawRow {
  const { value } = investment;
  const changed = eventsOf(investment).length > 0;
  const gain = changed ? investment.yearEnd : value.deferredGain;
  const row = holdingRow(investment, gain ?? {}, gain === undefined);
  return value.formerQofEin === undefined
    ? row
    : { ...row, description: `Formerly ${value.formerQofEin}; ${value.description}` };
}

const columnsOf = (amounts: ReadonlyArray<QofGainAmounts | undefined>): GainColumns => ({
  shortTerm: roundDollars(sumOrBlank(...amounts.map((amount) => amount?.shortTerm))),
  longTerm: roundDollars(sumOrBlank(...amounts.map((amount) => amount?.longTerm))),
});

/*
 * The Form 8949 side (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01,
 * b02; how-to-report-gain-previously-deferred-in-a::b01): code Z removes the gain
 * deferred this year (Part II, columns (e) and (f)); code Y adds the deferred
 * gain now included (Part III's event rows, not the basis adjustment rows). An
 * investment received from another taxpayer (code F) defers no gain of the taxpayer.
 */
function form8949Amounts(made: readonly QofInvestment[], all: readonly QofInvestment[]) {
  return {
    deferred: columnsOf(
      made
        .filter((investment) => investment.value.specialGainCode !== "F")
        .map((investment) => investment.value.deferredGain),
    ),
    included: columnsOf(all.flatMap(eventsOf).map((event) => event.includedGain)),
  };
}

/*
 * DECISION (2026-11-28, by the author): an investment received this year from
 * another taxpayer in a noninclusion transfer (code F) is a Part II row with its
 * deferred gain. Text A, Part II's own rule for it: "If you acquired the QOF
 * investment during the tax year in a transaction that was ... not an inclusion
 * event ... Enter in column (d) special gain code 'F.'" (irs-8997-form-2025::sec::part-ii::b01).
 * Text B, the part's purpose: "Complete Part II to report your capital gains for
 * the current tax year that were deferred by investing in a QOF" (part-ii::b01).
 * The engine follows Text A, and Form 8949 code Z leaves the row out (form8949Amounts).
 * Reason: the part's specific rule names the case, and Part IV (part-iv::b01) then
 * equals Part I plus Part II less Part III.
 */
export function form8997Lines(investments: readonly QofInvestment[]): Form8997Lines {
  const before = investments.filter((each) => yearOf(each.value.dateAcquired) < TAX_YEAR);
  const made = investments.filter((each) => yearOf(each.value.dateAcquired) === TAX_YEAR);
  const events = investments
    .flatMap(eventRows)
    .sort((first, second) => first.order.localeCompare(second.order));
  const dispositions = investments
    .flatMap(eventsOf)
    .flatMap((event) => (event.disposition ? [event.disposition] : []));
  return {
    partI: partOf(before.map((each) => holdingRow(each, each.value.deferredGain))),
    partII: partOf(made.map((each) => holdingRow(each, each.value.deferredGain))),
    partIII: partOf(events.map(({ order: _order, ...row }) => row)),
    partIV: partOf(investments.filter((each) => each.value.heldAtYearEnd).map(yearEndRow)),
    disposed: dispositions.length > 0,
    dispositionWithout1099B: dispositions.some((each) => !each.form1099BReceived),
    form8949: form8949Amounts(made, investments),
  };
}

/* An investment whose Part IV row waits for the stated year-end amount. */
export function waitsForYearEnd(investment: QofInvestment): boolean {
  return (
    investment.value.heldAtYearEnd &&
    eventsOf(investment).length > 0 &&
    investment.yearEnd === undefined
  );
}

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

function eventGap(event: QofEventValue): string | undefined {
  if (!isIsoDate(event.date) || yearOf(event.date) !== TAX_YEAR) {
    return `an event date that is not a ${TAX_YEAR} date (YYYY-MM-DD)`;
  }
  if (!isText(event.description)) return "an event with no description";
  if (event.includedGain !== undefined && !isQofGainAmounts(event.includedGain, true)) {
    return "an included gain that is not an amount of 0 or more";
  }
  const adjustment = event.basisAdjustment;
  if (
    adjustment !== undefined &&
    (!(adjustment.holdingPeriod in BASIS_ADJUSTMENT_ROWS) ||
      !isQofGainAmounts(adjustment.amount, true))
  ) {
    return "a basis adjustment with no 5-year or 7-year period or no amount";
  }
  const disposition = event.disposition;
  if (disposition !== undefined && typeof disposition.form1099BReceived !== "boolean") {
    return "a disposition that does not say whether a Form 1099-B came";
  }
  return undefined;
}

/* Why a fact cannot fill its rows, or undefined when it can. */
export function qofInvestmentGap(investment: QofInvestment): string | undefined {
  const { value } = investment;
  const problem =
    (!isText(value.qofEin) ? "no fund EIN" : undefined) ??
    (!isIsoDate(value.dateAcquired) || yearOf(value.dateAcquired) > TAX_YEAR
      ? `a date acquired that is not a date (YYYY-MM-DD) on or before the end of ${TAX_YEAR}`
      : undefined) ??
    (!isText(value.description) ? "no description" : undefined) ??
    (value.specialGainCode !== undefined && !QOF_ORIGIN_CODES.includes(value.specialGainCode)
      ? "a special gain code other than A to F"
      : undefined) ??
    (!isQofGainAmounts(value.deferredGain, true)
      ? "no deferred gain of 0 or more in either column"
      : undefined) ??
    (typeof value.heldAtYearEnd !== "boolean" ? "no answer to held at year end" : undefined) ??
    (investment.yearEnd !== undefined && !isQofGainAmounts(investment.yearEnd, false)
      ? "a year-end deferred gain that is not an amount of 0 or more"
      : undefined) ??
    eventsOf(investment)
      .map(eventGap)
      .find((gap) => gap !== undefined);
  return problem === undefined
    ? undefined
    : `The qualified opportunity fund investment ${investment.key} has ${problem}, so Form 8997 cannot print its rows.`;
}
