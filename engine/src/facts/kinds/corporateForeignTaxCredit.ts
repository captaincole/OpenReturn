/*
 * Form 1118, the foreign tax credit of a corporation, as the filer's own
 * answers. "Use Form 1118 to compute a corporation's foreign tax credit"
 * (irs-1118-inst-2025::sec::general-instructions::b01); an individual files it
 * only with a section 962 election, "to be taxed at corporate rates on the
 * amount they must include in gross income under sections 951(a) and 951A"
 * (irs-1118-inst-2025::sec::who-must-file::b02). The engine does not compute a
 * corporation's return, so for a corporation these facts feed Form 1118 only;
 * for an individual making a section 962 election, Form 1040 line 16 reads
 * Form 1118 Schedule A column 3(b) and Schedule B, Part III, line 10
 * (federal/section962Tax.ts). An individual's own foreign taxes are Form
 * 1116's (foreignTaxCredit.ts) and are never read here.
 *
 * Three kinds of fact, with no official document behind them:
 * - corporate_ftc.filer: the header and the amounts every copy shares (lines 8a and 10, Part III line 9);
 * - corporate_ftc.category.<slug>: one separate category, one copy of the form;
 * - corporate_ftc.schedule_h: Schedule H, completed once.
 */

import type {
  Form1118Reductions,
  Form1118ScheduleCRow,
  Form1118ScheduleD,
  Form1118ScheduleE,
  Form1118ScheduleHValue,
} from "./corporateForeignTaxCreditSchedules.js";

export * from "./corporateForeignTaxCreditSchedules.js";

type FactRow = { key: string; value: unknown; category: string };

/* Line a codes (irs-1118-inst-2025::sec::code-category-of-income::b01). */
export const FORM_1118_CATEGORY_CODES = [
  "951A",
  "FB",
  "PAS",
  "901j",
  "RBT PAS",
  "RBT GEN",
  "RBT FB",
  "RBT 951A",
  "GEN",
] as const;
export type Form1118CategoryCode = (typeof FORM_1118_CATEGORY_CODES)[number];

/* Schedule A column 1(b) codes (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b01). */
export type Form1118AggregateCode = "863(b)" | "RIC" | "NOL" | "HTKO" | "951A" | "G2B" | "B2G";

/* Schedule A column 10 and 13(i) codes (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b08). */
export type Form1118CurrencyCode = "986c" | "987" | "988";

/* Schedule A columns 13(a) to 13(j) of one line. Absent: none. */
export interface Form1118RowDeductions {
  dividendsReceived?: number;
  foreignDerivedIntangible?: number;
  globalIntangible?: number;
  rentalDepreciation?: number;
  rentalOther?: number;
  sales?: number;
  services?: number;
  currencyLoss?: number;
  currencyLossCode?: Form1118CurrencyCode;
  other?: number;
}

/*
 * Schedule B, Part I columns the filer states for the line of the same
 * letter: column 1's dates and columns 2(a) and 2(c) to 2(i). Column 2(b)
 * comes from Schedule E, column 3 from Schedules C, D and E. Absent: none.
 */
export interface Form1118RowTaxes {
  /* "YYYY-MM-DD". With the accrued method, both dates (irs-1118-inst-2025::sec::schedule-b::b03). */
  datePaid?: string;
  dateAccrued?: string;
  dividends?: number;
  branchRemittances?: number;
  interest?: number;
  rentsAndRoyalties?: number;
  otherWithheld?: number;
  sales?: number;
  services?: number;
  other?: number;
}

/* One Schedule A line (A, B or C) and the Schedule B, Part I line of the same letter. */
export interface Form1118IncomeRow {
  /* Column 1(a): the EIN or reference ID of the related person or QBU, "Branch", or absent. */
  identifyingNumber?: string;
  /* Column 1(b). */
  aggregateCode?: Form1118AggregateCode;
  /* Column 2: the two-letter country code. */
  country?: string;
  /* Columns 3(a) to 11 (column 3(b) is figured). Absent: none. */
  inclusions?: number;
  dividends?: number;
  interest?: number;
  rentsAndRoyalties?: number;
  sales?: number;
  services?: number;
  currencyGain?: number;
  currencyGainCode?: Form1118CurrencyCode;
  other?: number;
  deductions?: Form1118RowDeductions;
  /*
   * Column 17 of a RIC or HTKO line, which reports only the net amount
   * (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b02–b03).
   */
  netIncome?: number;
  taxes?: Form1118RowTaxes;
}

/* One separate category: one copy of Form 1118 with its Schedules A to G. */
export interface Form1118CategoryValue {
  code: Form1118CategoryCode;
  /* Line b (901j) or line c (an RBT code): the two-letter country code. */
  country?: string;
  rows: Form1118IncomeRow[];
  /* Schedule A, totals of column 15: the NOL deduction of the category. Absent: none. */
  netOperatingLoss?: number;
  /* Part II line 1b: section 909 taxes released this year. Absent: none. */
  releasedSuspendedTaxes?: number;
  /* Part II line 4: the tax of reclassified high-taxed income, positive or negative. Absent: none. */
  highTaxKickout?: number;
  /*
   * Part II line 5's carryover from earlier years with no Schedule K answers
   * yet. Line 5 is Schedule K (Form 1118), line 3, column (xiv), plus
   * Schedule I (Form 1118), Part III, line 3 (federal/1118/links.ts), so a
   * carryover here files Schedule K, which asks for its history; this amount
   * is read only when Schedule K does not file for the category. Absent: none.
   */
  carryover?: number;
  /*
   * Part II line 7 when Schedule J (Form 1118) is required. Form 1118 reads
   * Schedule J, Part I, line 11 when Schedule J files; this amount is read
   * only when it does not. Absent: not required.
   */
  scheduleJIncome?: number;
  /* Part II line 12: the section 960(c)(1) increase. Absent: none. */
  limitationIncrease?: number;
  scheduleC?: Form1118ScheduleCRow[];
  scheduleD?: Form1118ScheduleD;
  scheduleE?: Form1118ScheduleE;
  reductions?: Form1118Reductions;
}

/* The header and the lines every copy shares. */
export interface Form1118FilerValue {
  /* "Name of corporation" and "Employer identification number"; a section 962 elector's own name and number. */
  name: string;
  identifyingNumber: string;
  /* A tax year other than calendar 2025: "YYYY-MM-DD". Absent: calendar 2025. */
  fiscalYear?: { beginning: string; ending: string };
  /*
   * Whether the filer elects to credit foreign taxes (default true when Form
   * 1118 files by decision; false when filing Schedule A + Schedule J only for
   * OFL/ODL/SLL reporting without claiming a credit,
   * irs-1118-inst-2025::sec::who-must-file::b01).
   */
  electsCredit?: boolean;
  /* Schedule B, Part I, column 1: "the cash method or the accrual method, but not both" (irs-1118-inst-2025::sec::schedule-b::b02). Required only when electing a credit. */
  method?: "paid" | "accrued";
  /* Part II line 8a: taxable income from the filer's tax return. */
  taxableIncome: number;
  /*
   * Part II line 8b other than Schedule H's: "taxable income that should not
   * be taken into account in computing the foreign tax credit limitation" is
   * positive (irs-1118-inst-2025::sec::line-8b::b01). The same worldwide
   * income divides every category, so it is the filer's. Absent: none.
   */
  taxableIncomeAdjustments?: number;
  /* Part II line 10: regular tax liability under section 26(b), less any American Samoa credit. Required only when electing a credit. */
  usIncomeTax?: number;
  /* Part III line 9: the boycott factor reduction, Schedule C (Form 5713), line 2a(3). Absent: none. */
  boycottReduction?: number;
}

export interface Form1118CategoryFact {
  key: string;
  value: Form1118CategoryValue;
}

const CATEGORY = "foreign";
const CATEGORY_PREFIX = "corporate_ftc.category.";

export const FORM_1118_FILER_KEY = "corporate_ftc.filer";
export const FORM_1118_SCHEDULE_H_KEY = "corporate_ftc.schedule_h";

export function makeForm1118CategoryFactKey(slug: string): string {
  return `${CATEGORY_PREFIX}${slug}`;
}

export function isForm1118CategoryFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 3 && key.startsWith(CATEGORY_PREFIX) && parts[2] !== "";
}

/* The latest value of one key, or undefined. */
function latestOf(facts: ReadonlyArray<FactRow>, key: string): unknown {
  return facts.filter((row) => row.category === CATEGORY && row.key === key).at(-1)?.value;
}

export function getForm1118FilerFact(
  facts: ReadonlyArray<FactRow>,
): Form1118FilerValue | undefined {
  return latestOf(facts, FORM_1118_FILER_KEY) as Form1118FilerValue | undefined;
}

export function getForm1118ScheduleHFact(
  facts: ReadonlyArray<FactRow>,
): Form1118ScheduleHValue | undefined {
  return latestOf(facts, FORM_1118_SCHEDULE_H_KEY) as Form1118ScheduleHValue | undefined;
}

/* Every category, in the order its key was first recorded; a key recorded again takes the later value. */
export function getForm1118CategoryFacts(facts: ReadonlyArray<FactRow>): Form1118CategoryFact[] {
  const latest = new Map<string, Form1118CategoryValue>();
  facts
    .filter((row) => row.category === CATEGORY && isForm1118CategoryFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as Form1118CategoryValue));
  return [...latest].map(([key, value]) => ({ key, value }));
}
