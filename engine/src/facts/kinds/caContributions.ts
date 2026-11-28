/*
 * Voluntary contributions on a California return, codes 400 to 449: "You can
 * make voluntary contributions to the funds listed on Form 540 2EZ"
 * (ca-540-2ez-booklet-2025::sec::contributions::b01). One fact per fund the
 * taxpayer gives to, keyed by its code, holding whole dollars. No fact for a
 * fund means no contribution. The taxpayer states each amount.
 */

/* The funds printed on the 2025 Form 540 2EZ, in the order of the form. */
export const CA_CONTRIBUTION_CODES = [
  400, 401, 403, 405, 406, 407, 408, 413, 422, 423, 424, 431, 438, 439, 445, 447, 448, 449,
] as const;

export type CaContributionCode = (typeof CA_CONTRIBUTION_CODES)[number];

/* Cade records each contribution in this category. */
export const CA_CONTRIBUTION_CATEGORY = "other";
const CA_CONTRIBUTION_PREFIX = "ca_contribution.code_";

export function makeCaContributionFactKey(code: CaContributionCode): string {
  return `${CA_CONTRIBUTION_PREFIX}${code}`;
}

/* The amount for one fund, or undefined when no number is recorded. */
export function caContributionAmount(
  factByKey: ReadonlyMap<string, unknown>,
  code: CaContributionCode,
): number | undefined {
  const value = factByKey.get(makeCaContributionFactKey(code));
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
