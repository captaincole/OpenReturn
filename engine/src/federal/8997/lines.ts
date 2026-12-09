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
  type QofPeriodStarts,
} from "../../facts/index.js";
import { roundDollars, sumOrBlank } from "../../money.js";
import { basisIncreaseGap } from "./basisIncrease.js";
import { periodGap } from "./period.js";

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
  /*
   * What the Form 8949 rows carry: the code Z deferrals and the code Y
   * inclusions, whole dollars, of every gain but a section 1231 gain (code B).
   * Schedule D lines 3 and 10, column (g), take them.
   */
  form8949: Form8949Amounts;
  /*
   * A section 1231 gain (code B): its code O row cancels its code Z or Y row on
   * Form 8949, and the amount goes on Form 4797 line 2 instead
   * (irs-8949-inst-2025::sec::how-to-report-eligible-gains-from-section-1231::b01,
   * b02; irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02, b03).
   */
  section1231: Form8949Amounts;
  /*
   * The collectibles gain (code D) among the form8949 amounts. The gain keeps
   * its character when deferred and when included: "These attributes include
   * those taken into account by sections 1(h), 1222"
   * (cfr-26-2025::sec::s1.1400z2(a)-1::c-1-i). Its Form 8949 Part II rows are
   * collectibles items, which line 1 of the 28% Rate Gain Worksheet totals
   * (irs-1040sd-inst-2025::sec::line-18::b02).
   */
  collectibles: Form8949Amounts;
}

export interface Form8949Amounts {
  deferred: GainColumns;
  included: GainColumns;
}

export interface QofInvestment {
  key: string;
  value: QofInvestmentFactValue;
  /* The stated deferred gain at the end of the year (qofYearEndGainKeyOf); absent: not stated. */
  yearEnd?: QofGainAmounts;
  /* The stated start of each deferred column's 180-day period (qofPeriodStartKeyOf); absent: not stated. */
  periodStart?: QofPeriodStarts;
}

/* A row before rounding: the totals add with cents and round once (AGENTS.md, rounding). */
type RawRow = Omit<QofRow, "shortTerm" | "longTerm"> & GainColumns;

const yearOf = (date: string): number => Number(date.slice(0, 4));

/* YYYY-MM-DD as MM/DD/YYYY, the form's date format; no check, so a bad date never throws here. */
function usDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

/* Column (d) for an investment received in, or transferred by, a noninclusion transfer. */
const NONINCLUSION_TRANSFER_CODE = "F";

/*
 * The tax year whose return reports the deferral: Part I holds the deferrals
 * of earlier years, Part II those of the tax year (face-part-i::b01,
 * face-part-ii::b01). A gain realized late in 2024 and invested early in 2025
 * is a 2024 deferral. An interest received in a noninclusion transfer (code F)
 * goes in Part II when "acquired ... during the tax year" (part-ii::b01).
 *
 * DECISION (2026-11-28, by the author, 8997-3): an investment made in 2025 for a gain
 * of 2024 is a Part I row. Text A, the face: "Part I Total QOF Investment
 * Holdings Due to Deferrals Prior to Beginning of Tax Year"
 * (irs-8997-form-2025::sec::face-part-i::b01), and Part II is "Current Tax Year
 * Capital Gains Deferred" (face-part-ii::b01). Text B, the instructions:
 * "Complete Part I to declare your QOF investments held at the beginning of the
 * current tax year" (part-i::b01), which the investment was not. The engine
 * follows Text A. Reason: Part IV counts "prior tax year(s) deferrals"
 * (part-iv::b01), so only Text A keeps Part IV equal to Part I plus Part II less
 * Part III, and the form's arithmetic wins (docs/rule-decisions.md).
 */
export function deferralYearOf(value: QofInvestmentFactValue): number {
  if (value.specialGainCode === NONINCLUSION_TRANSFER_CODE) return yearOf(value.dateAcquired);
  return value.gainYear ?? yearOf(value.dateAcquired);
}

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
 * Parts I and II: a transfer of the investment to another taxpayer that was, in
 * whole or in part, not an inclusion event puts "the taxpayer name, the TIN,
 * and the date the QOF investment was disposed of" in column (c) and "special
 * gain code 'F'" in column (d) (irs-8997-form-2025::sec::part-i::b02,
 * part-ii::b02). Column (c) keeps the investment's own description first.
 */
function startRow(investment: QofInvestment): RawRow {
  const row = holdingRow(investment, investment.value.deferredGain);
  const transfers = eventsOf(investment).flatMap(({ date, transferee }) =>
    transferee ? [`${transferee.name}, TIN ${transferee.tin}, ${usDate(date)}`] : [],
  );
  if (transfers.length === 0) return row;
  return {
    ...row,
    description: [row.description, ...transfers].join("; "),
    specialGainCode: NONINCLUSION_TRANSFER_CODE,
  };
}

/*
 * Part III (part-iii::b01, b02): a row for each event, then a row for its basis
 * adjustment. An exception leaves columns (d) to (f) blank. Rows in date order.
 *
 * DECISION (2026-11-28, by the author, 8997-1): line 2 adds the basis adjustment rows.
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
function form8949Amounts(
  made: readonly QofInvestment[],
  all: readonly QofInvestment[],
): Form8949Amounts {
  return {
    deferred: columnsOf(
      made
        .filter((investment) => investment.value.specialGainCode !== NONINCLUSION_TRANSFER_CODE)
        .map((investment) => investment.value.deferredGain),
    ),
    included: columnsOf(all.flatMap(eventsOf).map((event) => event.includedGain)),
  };
}

const isSection1231 = (investment: QofInvestment) => investment.value.specialGainCode === "B";
const notSection1231 = (investment: QofInvestment) => !isSection1231(investment);
const isCollectibles = (investment: QofInvestment) => investment.value.specialGainCode === "D";

/*
 * DECISION (2026-11-28, by the author, 8997-2): an investment received this year from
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
  const before = investments.filter((each) => deferralYearOf(each.value) < TAX_YEAR);
  const made = investments.filter((each) => deferralYearOf(each.value) === TAX_YEAR);
  const events = investments
    .flatMap(eventRows)
    .sort((first, second) => first.order.localeCompare(second.order));
  const dispositions = investments
    .flatMap(eventsOf)
    .flatMap((event) => (event.disposition ? [event.disposition] : []));
  return {
    partI: partOf(before.map(startRow)),
    partII: partOf(made.map(startRow)),
    partIII: partOf(events.map(({ order: _order, ...row }) => row)),
    partIV: partOf(investments.filter((each) => each.value.heldAtYearEnd).map(yearEndRow)),
    disposed: dispositions.length > 0,
    dispositionWithout1099B: dispositions.some((each) => !each.form1099BReceived),
    form8949: form8949Amounts(made.filter(notSection1231), investments.filter(notSection1231)),
    section1231: form8949Amounts(made.filter(isSection1231), investments.filter(isSection1231)),
    collectibles: form8949Amounts(made.filter(isCollectibles), investments.filter(isCollectibles)),
  };
}

const hasAmount = (columns: GainColumns) => Boolean(columns.shortTerm || columns.longTerm);

/*
 * The investment facts that give Form 8949 a row this year (a code Z deferral
 * or a code Y inclusion, irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01;
 * how-to-report-gain-previously-deferred-in-a::b01), so Form 8949 and Schedule D
 * file. A fact the form cannot read counts, so its gap shows on Schedule D.
 */
export function qofForm8949FactKeys(investments: readonly QofInvestment[]): string[] {
  return investments
    .filter((investment) => {
      if (qofInvestmentGap(investment) !== undefined) return true;
      const { form8949, section1231 } = form8997Lines([investment]);
      return [form8949, section1231].some(
        (amounts) => hasAmount(amounts.deferred) || hasAmount(amounts.included),
      );
    })
    .map((investment) => investment.key);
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
  const transferee = event.transferee;
  if (transferee !== undefined && !(isText(transferee.name) && isText(transferee.tin))) {
    return "a transferee with no name or no TIN";
  }
  const disposition = event.disposition;
  if (disposition !== undefined && typeof disposition.form1099BReceived !== "boolean") {
    return "a disposition that does not say whether a Form 1099-B came";
  }
  return undefined;
}

/*
 * The date and the gain's year: a deferral of this year or an earlier one, and
 * an investment in the gain's year or the next (the 180-day window,
 * purpose-of-form::b02; period.ts checks the days). An investment made in 2026
 * for a 2025 gain is a 2025 deferral.
 */
function dateGap(value: QofInvestmentFactValue): string | undefined {
  if (!isIsoDate(value.dateAcquired)) return "a date acquired that is not a date (YYYY-MM-DD)";
  const gainYear = value.gainYear;
  if (gainYear !== undefined && value.specialGainCode !== NONINCLUSION_TRANSFER_CODE) {
    const acquired = yearOf(value.dateAcquired);
    if (!Number.isInteger(gainYear) || gainYear > TAX_YEAR) {
      return `a gain year that is not ${TAX_YEAR} or earlier`;
    }
    if (acquired !== gainYear && acquired !== gainYear + 1) {
      return "a date acquired that is not in the gain year or the next (the 180-day window)";
    }
    return undefined;
  }
  return yearOf(value.dateAcquired) > TAX_YEAR
    ? `a date acquired after ${TAX_YEAR} with no gain year of ${TAX_YEAR}`
    : undefined;
}

/* Why a fact cannot fill its rows, or undefined when it can. */
export function qofInvestmentGap(investment: QofInvestment): string | undefined {
  const { value } = investment;
  const problem =
    (!isText(value.qofEin) ? "no fund EIN" : undefined) ??
    dateGap(value) ??
    periodGap(value, investment.periodStart) ??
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
      .find((gap) => gap !== undefined) ??
    basisIncreaseGap(value);
  return problem === undefined
    ? undefined
    : `The qualified opportunity fund investment ${investment.key} has ${problem}, so Form 8997 cannot print its rows.`;
}
