/*
 * Schedule J (Form 1118): the balances a corporation carries from last year's
 * Schedule J and the choices it makes this year, as its own stated answers.
 * "Complete Schedule J only once" (irs-1118-schj-inst-2025::sec::general-instructions::b01),
 * so the schedule has one fact next to Form 1118's (corporateForeignTaxCredit.ts).
 * The categories' income or loss before adjustments is not stated here: Part I,
 * line 1 takes it from Form 1118 itself (irs-1118-schj-inst-2025::sec::line-1::b01).
 * No official document holds these answers.
 */

type FactRow = { key: string; value: unknown; category: string };

/* The five separate limitation columns, (i) to (v) of every part. */
export const FORM_1118_SCHEDULE_J_COLUMNS = [
  "section951A",
  "foreignBranch",
  "passive",
  "general",
  "other",
] as const;
export type Form1118ScheduleJColumn = (typeof FORM_1118_SCHEDULE_J_COLUMNS)[number];

/* Whole-dollar amounts by column. Absent: none. */
export type Form1118ScheduleJAmounts = Partial<Record<Form1118ScheduleJColumn, number>>;

/* One overall foreign loss account or overall domestic loss account of one column. */
export interface Form1118LossAccount {
  /* Line 1: "Enter the ending balances from last year's schedule" (irs-1118-schj-inst-2025::sec::line-1-2::b01). Absent: none. */
  beginning?: number;
  /*
   * Line 2, pre-recapture additions that increase the balance available for
   * current-year recapture, such as a joining consolidated group member's
   * account added upon joining (Regulations section 1.1502-9(c)(1), (b)(5)) or
   * a trust beneficiary allocation (Regulations section 1.904(f)-5(c)). A
   * positive amount. Absent: none.
   */
  preRecaptureAdditions?: number;
  /*
   * Line 2, end-of-year additions apart from this year's own losses (Part I
   * line 4 or line 5, which the engine adds), such as carryback additions
   * (Regulations sections 1.904(f)-1(d)(1), 1.904(g)-1(b)(2), (d)(1)): summed
   * into Part III/IV line 2 but excluded from current-year recapture. A
   * positive amount. Absent: none.
   */
  otherAdditions?: number;
  /* Line 3: a reduction other than recapture (Regulations section 1.904(f)-1(e), 1.904(g)-1(e)). A positive amount. Absent: none. */
  reductions?: number;
}

/* The section 904(g)(5) election (irs-1118-schj-inst-2025::sec::line-10::b02). */
export interface Form1118DomesticLossElection {
  /* The percentage that replaces 50: more than 50, at most 100. */
  percentage: number;
  /* True when every Part IV, line 1 balance is a pre-2018 unused overall domestic loss, the only loss the election reaches. */
  onlyPre2018Losses: boolean;
}

export interface Form1118ScheduleJValue {
  /*
   * Part II of last year's Schedule J: for each category that had a separate
   * limitation loss (the row), the income still to be recharacterized as
   * income of each other category (the column), as positive amounts
   * (irs-1118-schj-inst-2025::sec::part-ii::b02). Absent: none.
   */
  priorRecharacterizationBalances?: Partial<
    Record<Form1118ScheduleJColumn, Form1118ScheduleJAmounts>
  >;
  /* Part III, by column. Absent: no account. */
  overallForeignLossAccounts?: Partial<Record<Form1118ScheduleJColumn, Form1118LossAccount>>;
  /* Part IV, by column: the separate category whose income a U.S. source loss reduced. Absent: no account. */
  overallDomesticLossAccounts?: Partial<Record<Form1118ScheduleJColumn, Form1118LossAccount>>;
  /*
   * The annual election "to recapture a greater portion of the balance in an
   * overall foreign loss account" (irs-1118-schj-inst-2025::sec::line-7::b02):
   * the percentage of Part I line 6 income treated as U.S. source, more than
   * 50 and at most 100. Absent: no election, 50%.
   */
  electedForeignLossRecapturePercentage?: number;
  /* Absent: no election, 50%. */
  electedDomesticLossRecapture?: Form1118DomesticLossElection;
  /*
   * True when the corporation disposed of property used in a foreign trade or
   * business that section 904(f)(3) reaches (irs-1118-schj-inst-2025::sec::line-7::b03).
   * Absent: none.
   */
  section904f3Disposition?: boolean;
  /*
   * The name of the country of the column (v) category, for its label ("RBT -
   * Country X, Passive", irs-1118-schj-inst-2025::sec::computer-generated-schedule::b02).
   * Absent: the country code stated on Form 1118.
   */
  otherCategoryCountryName?: string;
}

const CATEGORY = "foreign";
export const FORM_1118_SCHEDULE_J_KEY = "corporate_ftc.schedule_j";

/* The latest Schedule J fact, or undefined. */
export function getForm1118ScheduleJFact(
  facts: ReadonlyArray<FactRow>,
): Form1118ScheduleJValue | undefined {
  return facts
    .filter((row) => row.category === CATEGORY && row.key === FORM_1118_SCHEDULE_J_KEY)
    .at(-1)?.value as Form1118ScheduleJValue | undefined;
}
