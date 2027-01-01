/*
 * One fact per Form 1095-A (Health Insurance Marketplace Statement), one per
 * policy. Form 8962 reads it: line 11 takes the line 33 annual totals, lines
 * 12–23 the monthly rows (irs-8962-inst-2025::sec::line-11::b01). The
 * Form 8962 answers a taxpayer states sit in PREMIUM_TAX_CREDIT_KEYS.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface MarketplacePerson {
  name: string;
  ssn?: string;
  /* MM/DD/YYYY. The Marketplace prints it only when it has no SSN. */
  dob?: string;
}

/* Part II, lines 16–20. */
export interface MarketplaceCoveredIndividual extends MarketplacePerson {
  startDate?: string; // column D, MM/DD/YYYY
  endDate?: string; // column E
}

/* One row of Part III: columns A, B and C. A blank cell is undefined. */
export interface MarketplaceCoverageAmounts {
  enrollmentPremium?: number; // A. Monthly enrollment premiums
  slcspPremium?: number; // B. Monthly second lowest cost silver plan (SLCSP) premium
  advancePayment?: number; // C. Monthly advance payment of premium tax credit
}

export interface MarketplaceCoverageFactValue {
  marketplaceId: string; // line 1
  policyNumber: string; // line 2
  issuerName?: string; // line 3
  recipient: MarketplacePerson; // lines 4–6
  recipientSpouse?: MarketplacePerson; // lines 7–9
  policyStartDate?: string; // line 10, MM/DD/YYYY
  policyEndDate?: string; // line 11
  address?: { street: string; city: string; state: string; zip: string }; // lines 12–15
  coveredIndividuals: MarketplaceCoveredIndividual[];
  /* Lines 21–32, January first: always 12 entries, an empty object for a month with no coverage. */
  months: MarketplaceCoverageAmounts[];
  annualTotals: MarketplaceCoverageAmounts; // line 33
}

/* Part III has one row per month, January first (lines 21–32). */
export const MARKETPLACE_MONTHS = 12;

/* A row with a column A or B amount: the form covers that month. */
export function rowShowsCoverage(row: MarketplaceCoverageAmounts | undefined): boolean {
  return row?.enrollmentPremium !== undefined || row?.slcspPremium !== undefined;
}

const MARKETPLACE_CATEGORY = "health_coverage";

/* A taxpayer can get several 1095-As from one Marketplace (one per policy). */
export function makeMarketplaceCoverageFactKey(
  marketplaceSlug: string,
  policySlug: string,
): string {
  return `marketplace.${marketplaceSlug}.1095a.${policySlug}`;
}

export function isMarketplaceCoverageFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 4 && parts[0] === "marketplace" && parts[2] === "1095a";
}

export function getMarketplaceCoverageFacts(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; value: MarketplaceCoverageFactValue }> {
  return facts
    .filter(
      (fact) => fact.category === MARKETPLACE_CATEGORY && isMarketplaceCoverageFactKey(fact.key),
    )
    .map((fact) => ({ key: fact.key, value: fact.value as MarketplaceCoverageFactValue }));
}

/* Form 8962 answers the taxpayer states (category "health_coverage"). */
export const PREMIUM_TAX_CREDIT_KEYS = {
  /*
   * Line A: an MFS filer who is a victim of domestic abuse or spousal
   * abandonment (Exception 2) and so may take the PTC. Asked only when MFS.
   */
  mfsException: "health_coverage.ptc.mfs_exception",
  /*
   * Line 9: the taxpayer shares a policy with another tax family (Part IV) or
   * elects the alternative calculation for the year of marriage (Part V).
   */
  allocatesPolicyOrMarriageCalc: "health_coverage.ptc.allocates_policy_or_marriage_calc",
  /*
   * Line 2b, Worksheet 1-2: the modified AGI (Form 1040 lines 11a and 2a, Form
   * 2555 lines 45 and 50, and line 6a less 6b) of the claimed dependents who
   * must file a 2025 return because their income meets the filing threshold,
   * added together; 0 when none must. A dependent who files only for a refund
   * does not count (irs-8962-inst-2025::sec::line-2b::b01). The engine adds a
   * child's interest and dividends on Form 8814 itself; any nontaxable social
   * security of that child belongs in this amount (same block). Can be negative.
   * Asked when a dependent is claimed.
   */
  dependentsModifiedAgi: "health_coverage.ptc.dependents_modified_agi",
  /*
   * Line 4: highest-FPL state of residence during 2025 when a taxpayer moved
   * between AK/HI and the 48 states/DC or MFJ spouses resided in different
   * states (26 CFR 1.36B-1(h)). Optional override; not asked by default.
   */
  povertyLineState: "health_coverage.ptc.poverty_line_state",
  /*
   * Lines 11–23, column (b): corrected applicable SLCSP premium per month
   * (12 entries, January first; undefined keeps Form 1095-A column B) when no
   * APTC was paid or an unreported change in circumstances applies (Pub. 974).
   * Optional override; not asked by default.
   */
  applicableSlcspMonthly: "health_coverage.ptc.applicable_slcsp_monthly",
  /*
   * Lines 12–23: coverage that a Form 1095-A shows beginning after the 1st of
   * a month was effective on the date of a birth, adoption, placement for
   * adoption or in foster care, or a court order (true), so the month counts
   * as covered from the 1st; false, the month is not a coverage month (26 CFR
   * 1.36B-3(c)(1), (2)). Asked only when such a month has premiums.
   */
  enrolledOnEventDate: "health_coverage.ptc.enrolled_on_event_date",
  /*
   * Lines 11–23, column (e): the months a qualified small employer health
   * reimbursement arrangement (W-2 box 12 code FF) was provided, each with its
   * amounts (QsehraMonth in qsehra.ts). Asked when a W-2 reports code FF.
   */
  qsehra: "health_coverage.ptc.qsehra",
} as const;
