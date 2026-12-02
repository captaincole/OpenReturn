/*
 * Three Form 540 credits that the taxpayer qualifies for by facts of the
 * household, which no document carries
 * (ca-540-inst-2025::sec::line-43-through-line-45-additional-special-credits):
 * the credit for joint custody head of household (code 170), the credit for
 * dependent parent (code 173) and the credit for senior head of household
 * (code 163). One fact holds the answers. The engine checks the filing status
 * and the income limit itself and figures each credit on its worksheet.
 */

export interface CaHouseholdCreditsFactValue {
  /*
   * Code 170: unmarried at the end of 2025 (or married and living apart all
   * year), more than half the household expenses of a home that was the main
   * home of the taxpayer's child, stepchild or grandchild for 146 to 219 days,
   * under a custody decree or written agreement
   * (ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b01).
   */
  jointCustodyHeadOfHousehold?: boolean;
  /*
   * Code 173: the spouse was not a member of the household during the last six
   * months of the year, and the taxpayer furnished over half the household
   * expenses of a dependent mother's or father's home
   * (ca-540-inst-2025::sec::credit-for-dependent-parent-code-173::b01).
   */
  dependentParent?: boolean;
  /*
   * Code 163: 65 or older on December 31, 2025, and a head of household in
   * 2023 or 2024 for a qualifying individual who died during 2023 or 2024
   * (ca-540-inst-2025::sec::credit-for-senior-head-of-household-code-163::b01).
   */
  seniorHeadOfHousehold?: boolean;
}

export const CA_HOUSEHOLD_CREDITS_KEY = "ca_household_credits.qualification";

export const CA_HOUSEHOLD_CREDITS_CATEGORY = "other";

export function isCaHouseholdCredits(value: unknown): value is CaHouseholdCreditsFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fact = value as Record<string, unknown>;
  const flags = ["jointCustodyHeadOfHousehold", "dependentParent", "seniorHeadOfHousehold"];
  return flags.every((flag) => fact[flag] === undefined || typeof fact[flag] === "boolean");
}
