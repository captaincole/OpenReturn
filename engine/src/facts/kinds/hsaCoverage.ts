/*
 * Form 8889 answers. Employer HSA contributions come from W-2 box 12 code W and
 * distributions from Form 1099-SA, not from here. The keys below are the
 * taxpayer's; on a joint return the spouse's own HSA uses the same keys under
 * "hsa.spouse." (hsaKeysFor), because each spouse files a separate Form 8889
 * (irs-8889-inst-2025::sec::specific-instructions::b01).
 */

import type { FactsView } from "../../types.js";

export type HsaCoverageType = "self-only" | "family";
export type HsaOwner = "taxpayer" | "spouse";

export const HSA_COVERAGE_KEYS = {
  /* Line 1: the HDHP coverage, the plan in effect longer, or family on December 1. */
  coverageType: "hsa.coverage_type",
  /*
   * Line 3: the months of 2025 the person had HDHP coverage and no other
   * health coverage on the 1st (0 to 12). The Medicare months among them are
   * hsa.medicare_months; a dependent has no eligible month (8889/eligibility.ts).
   */
  coverageMonths: "hsa.coverage_months",
  ownContributions: "hsa.own_contributions",
  distributionsAllQualified: "hsa.distributions_all_qualified",
  /*
   * Form 8889 line 14b: distributions rolled over to another HSA, and excess
   * contributions (with their earnings) withdrawn by the return's due date
   * (irs-8889-inst-2025::sec::line-14b::b01). A number, recorded only when the
   * taxpayer states one.
   */
  rolledOverOrExcessWithdrawn: "hsa.distributions_rolled_over",
  /*
   * Line 3 worksheet: of the coverage months, those with family coverage, only
   * when the coverage type changed during 2025. Absent: every month had the
   * line 1 coverage.
   */
  familyCoverageMonths: "hsa.family_coverage_months",
  /*
   * The last-month rule: true when the person was an eligible individual on
   * December 1, 2025 and uses the rule, false otherwise
   * (irs-8889-inst-2025::sec::who-must-file::b02; decision 8889-2). Asked when
   * the coverage months are fewer than 12; with 12 the person was eligible on
   * December 1.
   */
  eligibleOnDecember1: "hsa.eligible_on_december_1",
  /*
   * Line 3, rule 4b: the HDHP coverage on December 1, 2025, "self-only" or
   * "family" (irs-8889-inst-2025::sec::line-3::b01). Asked only when the
   * last-month rule applies, the coverage type changed during 2025 and line 1
   * is family, which then may be the plan in effect longer (::line-1::b01).
   */
  decemberCoverageType: "hsa.december_coverage_type",
  /*
   * Line 15 when not every distribution paid qualified medical expenses: the
   * part that did (irs-8889-inst-2025::sec::line-15::b01). A number.
   */
  qualifiedMedicalExpensesPaid: "hsa.qualified_medical_expenses_paid",
  /* Line 10: the qualified HSA funding distribution from an IRA in 2025 (::line-10::b01). */
  fundingDistribution: "hsa.qualified_funding_distribution",
  /*
   * Line 17a: true when the account beneficiary became disabled before or
   * during 2025 (::exceptions-to-the-additional-20-tax::b01).
   */
  disabled: "hsa.disabled",
  /*
   * Line 17b: the part of line 16 paid out before the beneficiary turned 65 or
   * became disabled in 2025 (0 when disabled before 2025). A number.
   */
  taxableBeforeException: "hsa.taxable_before_exception",
  /*
   * Line 18: the person was eligible on December 1, 2024 only, used the
   * last-month rule for 2024, and stopped being an eligible individual in 2025
   * for a reason other than death or disability (::who-must-file::b03).
   * A LastMonthRuleFailure.
   */
  lastMonthRuleFailure: "hsa.last_month_rule_failure",
  /*
   * Line 19: the qualified HSA funding distributions whose testing period the
   * person failed in 2025, other than by death or disability
   * (::employer-contribution-worksheet::b02). A number.
   */
  fundingDistributionFailure: "hsa.funding_distribution_failure",
  /*
   * Line 3: of the coverage months, the months the person was enrolled in
   * Medicare on the 1st (0 to 12). "You cannot deduct any contributions for
   * any month in which you were enrolled in Medicare"
   * (irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01). Asked when
   * the person is 65 or older at the end of 2025.
   */
  medicareMonths: "hsa.medicare_months",
  /*
   * Excess employer contributions (line 9 above line 8 less line 10): true
   * when W-2 box 1 already includes them; false makes them "Other income"
   * (irs-8889-inst-2025::sec::excess-employer-contributions::b01). Asked only
   * when there is such an excess.
   */
  excessEmployerInWages: "hsa.excess_employer_in_wages",
  /*
   * Employer Contribution Worksheet line 2: employer contributions for 2024
   * that the 2025 W-2 box 12 code W includes
   * (irs-8889-inst-2025::sec::employer-contribution-worksheet::b01). A number,
   * recorded only when there is one.
   */
  employerPriorYearInCodeW: "hsa.employer_prior_year_contributions",
  /* Worksheet line 4: employer contributions for 2025 made in 2026. A number, recorded only when there is one. */
  employerPaidNextYear: "hsa.employer_contributions_paid_next_year",
} as const;

/*
 * Line 6: the percent of the family contribution limit allocated to the
 * taxpayer, when both spouses have HSAs and family coverage. Absent on a joint
 * return: an equal split (irs-8889-inst-2025::sec::line-6::b01). Required on a
 * separate return with family coverage: 100 when the spouse has no HSA.
 */
export const HSA_FAMILY_LIMIT_SHARE_KEY = "hsa.family_limit_share";

export type HsaKeys = { [K in keyof typeof HSA_COVERAGE_KEYS]: string };

const SPOUSE_PREFIX = "hsa.spouse.";

/* The keys of one person's Form 8889: the taxpayer's as above, the spouse's under "hsa.spouse.". */
export function hsaKeysFor(owner: HsaOwner): HsaKeys {
  if (owner === "taxpayer") return HSA_COVERAGE_KEYS;
  const entries = Object.entries(HSA_COVERAGE_KEYS).map(([name, key]) => [
    name,
    `${SPOUSE_PREFIX}${key.slice("hsa.".length)}`,
  ]);
  return Object.fromEntries(entries) as HsaKeys;
}

/*
 * The 2024 contributions that used the last-month rule: their total (own,
 * employer and funding distributions, as Form 8889 lines 2, 9 and 10 of 2024
 * show them) and the months of 2024 the person was actually an eligible
 * individual on the 1st, by coverage. familyLimitShare is the percent of the
 * 2024 family limit allocated to the person (absent: 100).
 */
export interface LastMonthRuleFailure {
  contributed: number;
  selfOnlyMonths: number;
  familyMonths: number;
  familyLimitShare?: number;
}

export interface HsaCoverage {
  coverageType?: HsaCoverageType;
  coverageMonths?: number;
  ownContributions?: number;
  distributionsAllQualified?: boolean;
  rolledOverOrExcessWithdrawn?: number;
  factKeys: string[];
}

export function getHsaCoverage(facts: FactsView): HsaCoverage {
  const out: HsaCoverage = { factKeys: [] };
  const read = (key: string): unknown => {
    const row = facts.get(key);
    if (row !== undefined) out.factKeys.push(key);
    return row?.value;
  };
  out.coverageType = read(HSA_COVERAGE_KEYS.coverageType) as HsaCoverageType | undefined;
  out.coverageMonths = read(HSA_COVERAGE_KEYS.coverageMonths) as number | undefined;
  out.ownContributions = read(HSA_COVERAGE_KEYS.ownContributions) as number | undefined;
  out.distributionsAllQualified = read(HSA_COVERAGE_KEYS.distributionsAllQualified) as
    boolean | undefined;
  out.rolledOverOrExcessWithdrawn = read(HSA_COVERAGE_KEYS.rolledOverOrExcessWithdrawn) as
    number | undefined;
  return out;
}

/* A stated last-month-rule failure; undefined when the fact is absent or malformed. */
export function readLastMonthRuleFailure(value: unknown): LastMonthRuleFailure | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  const isCount = (field: unknown) => typeof field === "number" && Number.isFinite(field);
  if (!isCount(fields.contributed) || !isCount(fields.selfOnlyMonths)) return undefined;
  if (!isCount(fields.familyMonths)) return undefined;
  if (fields.familyLimitShare !== undefined && !isCount(fields.familyLimitShare)) return undefined;
  return value as LastMonthRuleFailure;
}
