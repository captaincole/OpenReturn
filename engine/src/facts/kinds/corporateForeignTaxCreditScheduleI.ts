/*
 * Schedule I (Form 1118), the reduction of foreign oil and gas taxes, as the
 * filer's own answers. "If the corporation claims a credit for any income
 * taxes paid, accrued, or deemed paid during the tax year on combined foreign
 * oil and gas income, the amount of such taxes eligible for credit may be
 * reduced" (irs-1118-schi-form-2025::sec::who-must-file::b01). "Use a separate
 * Schedule I (Form 1118) for each applicable category of income"
 * (::face-header::b01), so there is one fact for each category, keyed by the
 * slug of that category's Form 1118 fact (corporate_ftc.category.<slug>). The
 * header and lines a to c come from the Form 1118 facts, never from here. No
 * official document holds these answers. Amounts are in U.S. dollars: "Report
 * all amounts in U.S. dollars" (::method-of-reporting::b01).
 */

type FactRow = { key: string; value: unknown; category: string };

/* One line of Part I (A to F): one foreign country or U.S. possession. */
export interface Form1118ScheduleIRow {
  /* Column 1(a): the EIN or reference ID number; blank for section 863(b) income (irs-1118-schi-form-2025::sec::part-i::b01). */
  identifyingNumber?: string;
  /* Column 1(b): the two-letter country code. */
  country?: string;
  /* Section 863(b) income: "use a single line", column 1(a) blank and "863(b)" in column 1(b) (::part-i::b01). */
  section863b?: boolean;
  /* Column 2: gross foreign oil and gas extraction income (section 907(c)(1)). Absent: none. */
  extractionIncome?: number;
  /* Column 3: gross foreign oil related income (section 907(c)(2)). Absent: none. */
  oilRelatedIncome?: number;
  /* Column 4: inclusions under sections 951(a) and 951A, with the section 78 gross-up, from combined foreign oil and gas income. Absent: none. */
  inclusions?: number;
  /* Column 5: other (a partnership's share, section 904(d)(3) interest; section 907(c)(3)). Absent: none. */
  otherIncome?: number;
  /* Columns 7 and 8: the deductions allocated and apportioned to this income. Absent: none. */
  allocableDeductions?: number;
  apportionedDeductions?: number;
  /* Columns 11 and 12: foreign oil and gas taxes paid or accrued, and deemed paid. Absent: none. */
  taxesPaidOrAccrued?: number;
  taxesDeemedPaid?: number;
}

/* The Schedule I of one category. */
export interface Form1118ScheduleIValue {
  rows: Form1118ScheduleIRow[];
  /* Part II line 1: "any recapture described in section 907(c)(4)" (irs-1118-schi-form-2025::sec::line-1::b01). Absent: none. */
  recapture?: number;
  /* Part III line 2: the sum of the carryovers of foreign oil and gas tax to this year (::line-2-2::b01). Absent: none. */
  carryover?: number;
}

export interface Form1118ScheduleIFact {
  key: string;
  /* The key of the Form 1118 category fact this schedule is attached to. */
  categoryKey: string;
  value: Form1118ScheduleIValue;
}

const CATEGORY = "foreign";
const SCHEDULE_I_PREFIX = "corporate_ftc.schedule_i.";
const CATEGORY_PREFIX = "corporate_ftc.category.";

/* The key of the Schedule I of the category fact corporate_ftc.category.<slug>. */
export function makeForm1118ScheduleIFactKey(slug: string): string {
  return `${SCHEDULE_I_PREFIX}${slug}`;
}

export function isForm1118ScheduleIFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 3 && key.startsWith(SCHEDULE_I_PREFIX) && parts[2] !== "";
}

/* Every Schedule I, in the order its key was first recorded; a key recorded again takes the later value. */
export function getForm1118ScheduleIFacts(facts: ReadonlyArray<FactRow>): Form1118ScheduleIFact[] {
  const latest = new Map<string, Form1118ScheduleIValue>();
  facts
    .filter((row) => row.category === CATEGORY && isForm1118ScheduleIFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as Form1118ScheduleIValue));
  return [...latest].map(([key, value]) => ({
    key,
    categoryKey: `${CATEGORY_PREFIX}${key.slice(SCHEDULE_I_PREFIX.length)}`,
    value,
  }));
}
