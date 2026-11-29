/*
 * FTB 4197, Information on Tax Expenditure Items: what an individual reports
 * for the Legislature under R&TC section 41 (ca-4197-inst-2025::sec::general-information::b01).
 * The form changes no tax. Three kinds of fact, each one whole item the
 * taxpayer states; whether there is one is Cade's question:
 *
 * 1. An exclusion from gross income (Part I, columns (a) and (e)): a wildfire
 *    settlement, a turf rebate, an emergency financial aid grant, a discharged
 *    student loan, a wildfire mitigation payment. The amount appears on no other
 *    line of the return, so it is stated. One fact per item; items with one code
 *    share one row.
 * 2. A commercial cannabis activity licensed under CA MAUCRSA that the
 *    taxpayer runs as a sole proprietor or through a single member LLC (Part I,
 *    code CBIS). The fact names the business (Schedule C) or the farm
 *    (Schedule F); column (b) comes from that schedule.
 * 3. A pass-through entity that conducts a commercial cannabis activity
 *    (Part II): the entity's schedule attached to the Schedule K-1 gives the
 *    share of deductions and credits (ca-568-sched-k1-inst-2025::sec::general-information::b03).
 *
 * Credits are stated as the credit form figures them, the way FTB 3801-CR
 * states its credits (caPassiveCredit.ts): the California credit forms of a
 * business are not in the engine. Each amount absent means none.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The exclusion codes of the chart, in its order
 * (ca-4197-inst-2025::sec::tax-expenditure-item-code-enter::b01). Each goes in
 * column (e). DME is for a corporation or an LLC only, never an individual.
 */
export const CA_TAX_EXPENDITURE_EXCLUSIONS = {
  TWWE: "Thomas and Woolsey Wildfires Exclusion",
  TRWCP: "Turf Replacement Water Conservation Program",
  EFAG: "Emergency Financial Aid Grants",
  ARPSLF: "ARPA Student Loans Forgiveness",
  KWE: "Kincade Wildfire Exclusion",
  ZWE: "Zogg Wildfire Exclusion",
  WMP: "Wildfire Mitigation Payment",
} as const;

export type CaTaxExpenditureExclusionCode = keyof typeof CA_TAX_EXPENDITURE_EXCLUSIONS;

/* The chart's code for a commercial cannabis activity (Part I and Part II). */
export const CA_CANNABIS_CODE = "CBIS";

export const isCaTaxExpenditureExclusionCode = (
  code: unknown,
): code is CaTaxExpenditureExclusionCode =>
  typeof code === "string" && Object.keys(CA_TAX_EXPENDITURE_EXCLUSIONS).includes(code);

export interface CaTaxExpenditureExclusionFactValue {
  code: CaTaxExpenditureExclusionCode;
  /*
   * "The amount of gross income exclusion this year" (ca-4197-inst-2025::sec::column-a::b05).
   * For TWWE and ZWE, "the amount excluded for federal purposes"
   * (::tax-expenditure-item-code-enter::b01). In dollars, 0 or more.
   *
   * DECISION (2026-11-28, by the author): for TWWE and ZWE the amount is the
   * one excluded for federal purposes. The chart says "Enter the amount
   * excluded for federal purposes in column (e)"
   * (ca-4197-inst-2025::sec::tax-expenditure-item-code-enter::b01); column (e)
   * says "enter in column (e) the amount of gross income exclusion this year"
   * (ca-4197-inst-2025::sec::column-a::b05). The chart's row names these two
   * codes, so the more specific text wins. Decision A158 in docs/rule-decisions.md.
   */
  amount: number;
}

export interface CaCannabisActivityFactValue {
  /* The business fact (Schedule C) of the activity; a single member LLC is on Schedule C too. */
  businessKey?: string;
  /* The farm fact (Schedule F) of the activity, when it is a farm. One of the two keys. */
  farmKey?: string;
  /*
   * Column (c): the California credits the activity generated this year, as
   * each credit form figures them. FTB 3821's cannabis equity tax credit and
   * FTB 3820's own credit are not in it: FTB 4197 reads them from FTB 3821
   * (caCannabisEquity.ts) and FTB 3820 (state/ca/4197/highRoadCredit.ts).
   */
  creditsGenerated?: number;
  /* Column (d): the California credits from the activity claimed or used this year, as Schedule P (540) takes them; FTB 3821's and FTB 3820's credits are not in it either. */
  creditsClaimedUsed?: number;
}

/*
 * Why the share of the entity's deductions is not all claimed this year.
 * - passive: the cannabis business operated at a loss suspended by the passive
 *   activity loss rules; Worksheet I figures column (c)
 *   (ca-4197-inst-2025::sec::column-a-2::b01).
 * - basis_or_at_risk: a loss limited by the owner's basis or amount at risk.
 * Absent: every deduction from the entity is claimed this year.
 */
export type CaCannabisLossSuspension = "passive" | "basis_or_at_risk";

/* Worksheet I lines 1, 2 and 4, from the entity's schedule (::worksheet-i::b01). */
export interface CaCannabisWorksheetAmounts {
  grossReceipts: number;
  costOfGoodsSold: number;
  totalExpenses: number;
}

export interface CaCannabisPassThroughFactValue {
  /* The entity, as its Schedule K-1 names it. */
  entityName: string;
  /* The Schedule K-1 fact, when the K-1 is recorded. */
  k1Key?: string;
  /* Column (b): the share of total deductions on the entity's schedule (::column-a-2::b01). */
  deductionsFromPte: number;
  /* Column (d): the share of credits on the entity's schedule (::worksheet-i::b02). */
  creditsFromPte?: number;
  /* Column (e): of those credits, the amount claimed or used this year. */
  creditsClaimedUsed?: number;
  lossSuspension?: CaCannabisLossSuspension;
  /* Worksheet I amounts, for a passive loss. */
  worksheet?: CaCannabisWorksheetAmounts;
}

export interface CaTaxExpenditureFact<V> {
  key: string;
  value: V;
}

const CATEGORY = "other";
const EXCLUSION_PREFIX = "ca_tax_expenditure_exclusion.";
const CANNABIS_ACTIVITY_PREFIX = "ca_cannabis_activity.";
const CANNABIS_PASS_THROUGH_PREFIX = "ca_cannabis_pass_through.";

export const makeCaTaxExpenditureExclusionFactKey = (slug: string) => `${EXCLUSION_PREFIX}${slug}`;
export const makeCaCannabisActivityFactKey = (slug: string) => `${CANNABIS_ACTIVITY_PREFIX}${slug}`;
export const makeCaCannabisPassThroughFactKey = (slug: string) =>
  `${CANNABIS_PASS_THROUGH_PREFIX}${slug}`;

/* The prefix, then a slug with no dot. */
function hasPrefix(key: string, prefix: string): boolean {
  const slug = key.slice(prefix.length);
  return key.startsWith(prefix) && slug !== "" && !slug.includes(".");
}

export const isCaTaxExpenditureExclusionFactKey = (key: string) => hasPrefix(key, EXCLUSION_PREFIX);
export const isCaCannabisActivityFactKey = (key: string) =>
  hasPrefix(key, CANNABIS_ACTIVITY_PREFIX);
export const isCaCannabisPassThroughFactKey = (key: string) =>
  hasPrefix(key, CANNABIS_PASS_THROUGH_PREFIX);

function factsOf<V>(
  facts: ReadonlyArray<FactRow>,
  isKey: (key: string) => boolean,
): Array<CaTaxExpenditureFact<V>> {
  return facts
    .filter((row) => row.category === CATEGORY && isKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as V }));
}

/* Every exclusion fact, in the order recorded. */
export const getCaTaxExpenditureExclusionFacts = (facts: ReadonlyArray<FactRow>) =>
  factsOf<CaTaxExpenditureExclusionFactValue>(facts, isCaTaxExpenditureExclusionFactKey);

/* Every cannabis activity fact (Part I), in the order recorded. */
export const getCaCannabisActivityFacts = (facts: ReadonlyArray<FactRow>) =>
  factsOf<CaCannabisActivityFactValue>(facts, isCaCannabisActivityFactKey);

/* Every cannabis pass-through fact (Part II), in the order recorded: the order of the rows. */
export const getCaCannabisPassThroughFacts = (facts: ReadonlyArray<FactRow>) =>
  factsOf<CaCannabisPassThroughFactValue>(facts, isCaCannabisPassThroughFactKey);
