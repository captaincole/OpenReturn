/* Schedule 1 answers: income a taxpayer states with no document and no fact kind of its own. */

export const OTHER_INCOME_KEYS = {
  /* Line 8g: Alaska Permanent Fund dividends (every resident gets the same amount). */
  alaskaPermanentFundDividends: "other_income.alaska_permanent_fund_dividends",
  /* Line 2a: alimony received (a number). */
  alimonyReceived: "other_income.alimony_received",
  /* Line 2b: the date of the original divorce or separation agreement, YYYY-MM-DD. */
  alimonyReceivedAgreementDate: "other_income.alimony_received_agreement_date",
  /* A pre-2019 agreement changed after 2018 to say alimony is not income (boolean). */
  alimonyReceivedAgreementExcludes: "other_income.alimony_received_agreement_excludes",
  /* Line 8h: jury duty pay (a number). */
  juryDutyPay: "other_income.jury_duty_pay",
  /* Line 8i: prizes and awards (a number). */
  prizesAndAwards: "other_income.prizes_and_awards",
  /* Line 8k: income from exercising stock options not on a W-2 (a number). */
  stockOptions: "other_income.stock_options",
  /* Line 8z: other taxable income, a list of { description, amount, treatyExempt?, californiaExempt? }. */
  otherItems: "other_income.other_items",
  /*
   * The entry space at the top of Schedule 1: the Form 1099-K box 1a amounts
   * reported in error or for personal items sold at a loss, added over every
   * Form 1099-K (a number).
   */
  form1099KAmountInError: "other_income.form_1099k_amount_in_error",
  /* Line 7: unemployment compensation paid in 2025 and repaid in 2025, which 1099-G box 1 includes (a number). */
  unemploymentRepaid: "other_income.unemployment_repaid",
  /* Line 8j: gross income from an activity not engaged in for profit, a hobby (a number). */
  hobbyIncome: "other_income.hobby_income",
  /* Line 8l: income from renting personal property for profit, not in the business of renting it (a number). */
  personalPropertyRental: "other_income.personal_property_rental",
  /* Line 8m: the value of Olympic and Paralympic medals and the USOC prize money (a number). */
  olympicMedalsAndPrizes: "other_income.olympic_medals_and_prizes",
  /* Line 8q: the taxable part of the distributions from an ABLE account, as Pub. 907 figures it (a number). */
  ableTaxableDistributions: "other_income.able_taxable_distributions",
  /* Line 8r: scholarship and fellowship grants not on a W-2 that are taxable (a number). */
  scholarshipsNotOnW2: "other_income.scholarships_not_on_w2",
  /* Line 8s: nontaxable Medicaid waiver payments that W-2 box 1 includes, so they are on Form 1040 line 1a (a number). */
  medicaidWaiverInW2Box1: "other_income.medicaid_waiver_in_w2_box1",
  /*
   * Line 8t: a pension or annuity from a nonqualified deferred compensation
   * plan or a nongovernmental section 457 plan. The part W-2 box 1 includes
   * comes off Form 1040 line 1a; the other part was paid with no W-2 (numbers).
   */
  nonqualifiedPensionInW2Box1: "other_income.nonqualified_pension_in_w2_box1",
  nonqualifiedPensionNotOnW2: "other_income.nonqualified_pension_not_on_w2",
  /*
   * Line 8u: pay for work done as an inmate in a penal institution. The part
   * W-2 box 1 includes comes off Form 1040 line 1a; the other part was paid
   * with no W-2 (numbers).
   */
  inmateWagesInW2Box1: "other_income.inmate_wages_in_w2_box1",
  inmateWagesNotOnW2: "other_income.inmate_wages_not_on_w2",
  /* Line 8v: ordinary income from digital assets not reported elsewhere (staking, mining, forks) (a number). */
  digitalAssetIncome: "other_income.digital_asset_income",
} as const;

/* One line 8z entry: the type of income as the taxpayer names it, and the amount. */
export interface OtherIncomeItem {
  description: string;
  amount: number;
  /*
   * True only for income a U.S. tax treaty exempts, entered below 0 ("in
   * parentheses, on Schedule 1 (Form 1040), line 8z",
   * irs-pub-519-2025::sec::general-rule-for-resident-aliens::b02). Absent on
   * every other item: the sign of an amount does not say what the item is.
   */
  treatyExempt?: true;
  /*
   * A treaty exemption only: true when the income is "specifically exempted
   * for state purposes", so California does not add it back; false when
   * California taxes it (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15).
   * Asked on a California return (schedule-ca/treatyAnswers.ts).
   */
  californiaExempt?: boolean;
}

/* An entry with a description, a finite amount, and no mark or a true or false mark. */
function isOtherIncomeEntry(entry: unknown): entry is Record<string, unknown> {
  if (typeof entry !== "object" || entry === null) return false;
  const record = entry as Record<string, unknown>;
  const mark = record.treatyExempt;
  const california = record.californiaExempt;
  return (
    typeof record.description === "string" &&
    typeof record.amount === "number" &&
    Number.isFinite(record.amount) &&
    (mark === undefined || typeof mark === "boolean") &&
    (california === undefined || typeof california === "boolean")
  );
}

/*
 * The line 8z list, or undefined when it is absent or not a list of entries
 * with amounts. A mark of false reads as no mark.
 */
export function readOtherIncomeItems(value: unknown): OtherIncomeItem[] | undefined {
  if (!Array.isArray(value) || !value.every(isOtherIncomeEntry)) return undefined;
  return value.map((entry) => ({
    description: entry.description as string,
    amount: entry.amount as number,
    ...(entry.treatyExempt === true ? { treatyExempt: true as const } : {}),
    ...(entry.treatyExempt === true && typeof entry.californiaExempt === "boolean"
      ? { californiaExempt: entry.californiaExempt }
      : {}),
  }));
}
