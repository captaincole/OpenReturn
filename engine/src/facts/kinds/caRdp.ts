/*
 * Registered domestic partners (RDPs): each partner files a federal return as
 * single or head of household, and the couple files one California return as
 * married/RDP filing jointly (or separately) (ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b02).
 *
 * Three answers belong to such a filing:
 *
 * - The California filing status, a stated fact next to the federal decision
 *   (`decisions.scope.filing_status`, which stays this filing's federal status),
 *   as `filing_status.ca_hoh_marital_status` is for FTB 3532. The couple states
 *   it: being an RDP on December 31 and filing jointly or separately
 *   (ftb-pub-737-2025::sec::married-rdp-filing-jointly::b01). With no such fact
 *   the California status is the federal status.
 * - The other partner's own federal return, one fact: the amounts the
 *   California RDP Adjustments Worksheet (Schedule RDP) column B takes "from
 *   your federal Form 1040, line 1a through line 7a and from your federal
 *   Schedule 1 (Form 1040), line 1 through line 26" (ftb-pub-737-2025::sec::column-b::b01).
 *   The partner may prepare that return elsewhere, so the engine never figures
 *   it. The partner's name, SSN and date of birth are the spouse identity facts
 *   (facts/kinds/spouse.ts): for California an RDP is a spouse
 *   (ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b01).
 * - The column C adjustments the engine does not figure, one fact per line, as
 *   the couple states them (ftb-pub-737-2025::sec::column-c::b01).
 * - The other partner's California amounts on a joint California return
 *   (RDP_PARTNER_CALIFORNIA_KEY below): state wages, California withholding
 *   and payments, the partner's part of Schedule CA columns B and C, and the
 *   partner's Schedule A.
 */

type FactRow = { key: string; value: unknown; category: string };

/* The California filing status of this filing, when it is not the federal one: a filing status value. */
export const CA_FILING_STATUS_KEY = "filing_status.california";

/*
 * The worksheet lines that hold an amount of the partner's return, named as
 * the Schedule CA (540) lines they go to (ftb-pub-737-2025::sec::line-27-total::b01).
 * "2a" to "6a" are the TP2 boxes (tax-exempt interest, qualified dividends and
 * the gross IRA, pension and social security amounts). The totals (1z, b9a,
 * b10, c25, c26 and c27) add these and are not stated.
 */
export const RDP_PARTNER_LINES = [
  "1a",
  "1b",
  "1c",
  "1d",
  "1e",
  "1f",
  "1g",
  "1h",
  "2a",
  "2b",
  "3a",
  "3b",
  "4a",
  "4b",
  "5a",
  "5b",
  "6a",
  "6b",
  "7a",
  "b1",
  "b2a",
  "b3",
  "b4",
  "b5",
  "b6",
  "b7",
  "b8a",
  "b8b",
  "b8c",
  "b8d",
  "b8e",
  "b8f",
  "b8g",
  "b8h",
  "b8i",
  "b8j",
  "b8k",
  "b8l",
  "b8m",
  "b8n",
  "b8o",
  "b8p",
  "b8q",
  "b8r",
  "b8s",
  "b8t",
  "b8u",
  "b8v",
  "b8z",
  "c11",
  "c12",
  "c13",
  "c14",
  "c15",
  "c16",
  "c17",
  "c18",
  "c19a",
  "c20",
  "c21",
  "c23",
  "c24a",
  "c24b",
  "c24c",
  "c24d",
  "c24e",
  "c24f",
  "c24g",
  "c24h",
  "c24i",
  "c24j",
  "c24k",
  "c24z",
] as const;

export type RdpPartnerLine = (typeof RDP_PARTNER_LINES)[number];

/*
 * The couple's taxable social security is figured with Pub. 915 Worksheet 1:
 * line 3 takes Schedule B line 2 with Form 8815, and line 5 adds "Adoption
 * benefits (Form 8839, line 30)" and "Certain income of bona fide residents
 * of American Samoa (Form 4563, line 15)"
 * (irs-pub-915-2025::sec::filled-in-worksheet-1-figuring-your-taxable-benefits-2::b01, b02).
 * The student loan deduction adds back Form 4563 line 15 too (Pub. 970
 * Worksheet 4-1). None of them is on a line of the partner's Form 1040.
 */
export interface RdpPartnerExclusions {
  /* Form 8815 line 14: the savings bond interest the partner excludes. */
  savingsBondInterest: number;
  /* Form 8839 line 30: the employer-provided adoption benefits the partner excludes. */
  adoptionBenefits: number;
  /* Form 4563 line 15: the American Samoa income the partner excludes. */
  americanSamoa: number;
}

export interface RdpPartnerReturnValue {
  /*
   * Form 1040 line 11b of the partner's own return. The worksheet's column B
   * line 27 must equal it; when the stated lines add to another amount, a
   * line is missing or wrong, and the worksheet shows the gap.
   */
  adjustedGrossIncome: number;
  /*
   * Each line as the partner's Form 1040 or Schedule 1 prints it, in whole
   * dollars. A line that is absent holds nothing. Lines 8a, 8d and 8s are
   * positive amounts that the form subtracts (printed in parentheses), as on
   * Schedule 1; a loss is negative.
   */
  lines: Partial<Record<RdpPartnerLine, number>>;
  /*
   * Schedule D line 16 of the partner's return, before the capital loss limit.
   * Asked only when line 7a is the limited loss of $3,000: the couple's limit
   * is figured on the two partners' line 16 amounts together
   * (ftb-pub-737-2025::sec::line-7a::b01).
   */
  scheduleDLine16?: number;
  /*
   * Interest the partner paid on qualified student loans in 2025 (Form 1098-E
   * box 1). Asked on every joint return, 0 when none: the couple's deduction
   * is figured on both partners' interest (ftb-pub-737-2025::sec::line-21::b01),
   * and a partner whose own phase-out took the whole deduction prints no
   * line 21.
   */
  studentLoanInterestPaid?: number;
  /*
   * Income the partner's own return excludes that the couple's worksheets add
   * back. Asked on a joint return when either partner has social security
   * benefits or student loan interest; 0 for each when none.
   */
  exclusions?: RdpPartnerExclusions;
  /*
   * Someone else (a parent) claims the partner as a dependent on a 2025
   * return. Asked on a joint return when either partner paid student loan
   * interest: the couple deducts none if either is claimed
   * (irs-1040-inst-2025::sec::line-21::b01, section 221(c)).
   */
  claimedAsDependent?: boolean;
  /*
   * The dependents the partner claims on the partner's own federal return. A
   * joint California return claims them on Form 540 line 10, and this filing's
   * dependent facts do not hold them. 0 is an answer.
   */
  dependentsClaimed: number;
}

const PARTNER_CATEGORY = "other";
export const RDP_PARTNER_RETURN_KEY = "ca_rdp.partner_federal_return";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const linesAreAmounts = (lines: unknown): boolean =>
  typeof lines === "object" &&
  lines !== null &&
  Object.entries(lines as Record<string, unknown>).every(
    ([line, amount]) => (RDP_PARTNER_LINES as readonly string[]).includes(line) && isNumber(amount),
  );

const optionalNumber = (value: unknown): boolean => value === undefined || isNumber(value);

const EXCLUSION_FIELDS = ["savingsBondInterest", "adoptionBenefits", "americanSamoa"] as const;

const optionalExclusions = (value: unknown): boolean =>
  value === undefined ||
  (typeof value === "object" &&
    value !== null &&
    EXCLUSION_FIELDS.every((field) => isNumber((value as Record<string, unknown>)[field])));

/*
 * Cade writes this fact as one object, so check it. A field that is not an
 * amount, or a line the worksheet does not have, makes the whole fact
 * missing, and Cade asks again.
 */
export function readRdpPartnerReturn(
  facts: ReadonlyArray<FactRow>,
): RdpPartnerReturnValue | undefined {
  const row = facts.find(
    (fact) => fact.category === PARTNER_CATEGORY && fact.key === RDP_PARTNER_RETURN_KEY,
  );
  const value = row?.value as Record<string, unknown> | undefined;
  if (typeof value !== "object" || value === null) return undefined;
  const valid =
    isNumber(value.adjustedGrossIncome) &&
    isNumber(value.dependentsClaimed) &&
    linesAreAmounts(value.lines) &&
    optionalNumber(value.scheduleDLine16) &&
    optionalNumber(value.studentLoanInterestPaid) &&
    optionalExclusions(value.exclusions) &&
    (value.claimedAsDependent === undefined || typeof value.claimedAsDependent === "boolean");
  return valid ? (value as unknown as RdpPartnerReturnValue) : undefined;
}

/*
 * A separate California return (or a former RDP's single one) reports "half of
 * the community property plus all separate income"
 * (ftb-pub-737-2025::sec::division-of-income::b01), and the worksheet copies
 * column A from this filing's federal return (::column-a::b01). That return
 * splits community income only through Form 8958's items
 * (facts/kinds/communityProperty.ts). Without them this answer says whether
 * column A is already right: true when the federal return reports this
 * filing's half of the couple's community income and all its separate income,
 * or the couple has no community income (all separate, or an agreement); false
 * when it reports this filing's own earnings in full. Asked only then.
 */
export const RDP_COMMUNITY_INCOME_SPLIT_KEY = "ca_rdp.community_income_split";

export function readRdpCommunityIncomeSplit(facts: ReadonlyArray<FactRow>): boolean | undefined {
  const row = facts.find(
    (fact) => fact.category === PARTNER_CATEGORY && fact.key === RDP_COMMUNITY_INCOME_SPLIT_KEY,
  );
  return typeof row?.value === "boolean" ? row.value : undefined;
}

/*
 * The column C lines whose adjustment the couple states, because the engine
 * does not figure it (ftb-pub-737-2025::sec::column-c::b01). Each value is the
 * signed change from column A plus column B to column D: positive when it
 * raises the line, negative when it lowers it. On a Section C line the amount
 * is a deduction, so a positive adjustment raises the deduction.
 *
 * "7a" is the part of line 7a's adjustment that is not the capital loss limit
 * (a home sale exclusion, a transfer between the partners); the engine applies
 * the limit to the total. "6b" and "c21" are read only on a separate
 * California return: on a joint one the engine figures both lines. "b8c" is
 * read only on a joint one: on a separate one the engine figures the excess
 * of this filing's qualified principal residence exclusion over $375,000.
 */
export const RDP_ADJUSTMENT_LINES = [
  "1e",
  "1h",
  "4b",
  "5b",
  "6b",
  "7a",
  "b3",
  "b4",
  "b5",
  "b6",
  "b8c",
  "b8t",
  "b8v",
  "b8z",
  "c12",
  "c17",
  "c20",
  "c21",
  "c24d",
  "c24z",
] as const;

export type RdpAdjustmentLine = (typeof RDP_ADJUSTMENT_LINES)[number];

const ADJUSTMENT_CATEGORY = "other";
const ADJUSTMENT_PREFIX = "ca_rdp.adjustment.";

export function rdpAdjustmentKey(line: RdpAdjustmentLine): string {
  return `${ADJUSTMENT_PREFIX}${line}`;
}

/* Every stated column C adjustment, by line. A value that is not a number is not an answer. */
export function readRdpAdjustments(
  facts: ReadonlyArray<FactRow>,
): Partial<Record<RdpAdjustmentLine, number>> {
  const adjustments: Partial<Record<RdpAdjustmentLine, number>> = {};
  for (const line of RDP_ADJUSTMENT_LINES) {
    const row = facts.find(
      (fact) => fact.category === ADJUSTMENT_CATEGORY && fact.key === rdpAdjustmentKey(line),
    );
    if (isNumber(row?.value)) adjustments[line] = row.value;
  }
  return adjustments;
}
