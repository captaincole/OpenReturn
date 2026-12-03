/*
 * Answers about one Form 1099-R from an employer plan (a pension, an annuity,
 * a 401(k)) that the form does not print. Each key carries the 1099-R's payer
 * slug and distribution id (makeRetirementDistributionFactKey). Block ids are
 * in irs-1040-inst-2025::sec:: unless named.
 */

/*
 * A number: the part of the distribution the person rolled over within 60
 * days to a traditional IRA or another employer plan. "From this amount
 * [box 1], subtract any contributions (usually shown in box 5) that were
 * taxable to you when made. From that result, subtract the amount of the
 * rollover. Enter the remaining amount on line 5b" (age-or-combined-ages-at::b02).
 * A rollover to a Roth IRA is not tax-free (::b01), so it is not counted here.
 * A direct rollover (code G or H) shows its taxable amount in box 2a already.
 * Absent: nothing was rolled over.
 */
export function makePlanRolloverKey(payerSlug: string, distributionId: string): string {
  return `retirement.plan_rollover.${payerSlug}.${distributionId}`;
}

export function readPlanRollover(
  factByKey: ReadonlyMap<string, unknown>,
  payerSlug: string,
  distributionId: string,
): number | undefined {
  const value = factByKey.get(makePlanRolloverKey(payerSlug, distributionId));
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/* When the annuity started: it picks the Table 1 column, Table 2, and whether worksheet lines 6 and 7 apply. */
export type AnnuityStartPeriod =
  "before_1987" | "1987_to_november_18_1996" | "november_19_1996_to_1997" | "after_1997";

/*
 * The answers of the Simplified Method Worksheet (irs-pub-575-2025::sec::simplified-methodworksheet-a-keep-for-your-records::b01–b03)
 * for a pension or annuity whose 1099-R does not show the taxable amount
 * ("you must use the General Rule explained in Pub. 939 ... if your annuity
 * starting date ... was after July 1, 1986, see Simplified Method",
 * partially-taxable-pensions-and::b01).
 */
export interface AnnuityCostRecoveryFactValue {
  /*
   * The Simplified Method applies (simplified-method::b01): the annuity
   * started after November 18, 1996, it is paid from a qualified employee
   * plan, a qualified employee annuity or a tax-sheltered annuity, and on the
   * starting date the person was under 75 or had fewer than 5 years of
   * guaranteed payments; or it started after July 1, 1986 and the method was
   * used last year. False: the General Rule of Pub. 939.
   */
  simplifiedMethod: boolean;
  startPeriod?: AnnuityStartPeriod;
  /* Line 2: the cost in the plan at the annuity starting date, plus any death benefit exclusion (often 1099-R box 9b). */
  cost?: number;
  /* Line 4 of last year's worksheet: with it, lines 3 and 4 are skipped. */
  lastYearLine4?: number;
  /* Line 3, Table 1: the age at the annuity starting date (a single life, or an annuity that started before 1998). */
  ageAtStart?: number;
  /* Line 3, Table 2: the combined ages at the starting date, for an annuity after 1997 for the person's life and a beneficiary's. */
  combinedAgesAtStart?: number;
  /* Line 3, a fixed-period annuity: the number of monthly payments under the contract. */
  fixedPeriodPayments?: number;
  /* Line 5: the number of months for which this year's payments were made. */
  months?: number;
  /* Line 6: annuity amounts received after 1986 recovered tax free before (line 10 of last year's worksheet). Absent: none. */
  recoveredBefore?: number;
}

export function makeAnnuityCostRecoveryKey(payerSlug: string, distributionId: string): string {
  return `retirement.annuity_cost_recovery.${payerSlug}.${distributionId}`;
}

const AMOUNT_FIELDS: Array<keyof AnnuityCostRecoveryFactValue> = [
  "cost",
  "lastYearLine4",
  "ageAtStart",
  "combinedAgesAtStart",
  "fixedPeriodPayments",
  "months",
  "recoveredBefore",
];

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

/* The fact, or undefined when it is missing or a field is not an amount (Cade asks again). */
export function readAnnuityCostRecovery(
  factByKey: ReadonlyMap<string, unknown>,
  payerSlug: string,
  distributionId: string,
): AnnuityCostRecoveryFactValue | undefined {
  const value = factByKey.get(makeAnnuityCostRecoveryKey(payerSlug, distributionId));
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  if (typeof fields.simplifiedMethod !== "boolean") return undefined;
  return AMOUNT_FIELDS.every((field) => isAmount(fields[field]))
    ? (value as AnnuityCostRecoveryFactValue)
    : undefined;
}

const PREFIXES = ["retirement.plan_rollover.", "retirement.annuity_cost_recovery."];

/* A plan rollover or an annuity cost recovery key, with its payer and distribution ids. */
export function isPlanDistributionAnswerKey(key: string): boolean {
  const prefix = PREFIXES.find((each) => key.startsWith(each));
  if (prefix === undefined) return false;
  const ids = key.slice(prefix.length).split(".");
  return ids.length === 2 && !ids.includes("");
}
