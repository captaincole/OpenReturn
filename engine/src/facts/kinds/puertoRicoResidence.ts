/*
 * A bona fide resident of Puerto Rico: "your U.S. gross income doesn't include
 * income from sources within Puerto Rico. It does, however, include any income
 * you received for your services as an employee of the United States"
 * (irs-pub-501-2025::sec::residents-of-puerto-rico::b01). One fact for the
 * return: the fact says the taxpayer (or, on a joint return, a spouse) was a
 * bona fide resident of Puerto Rico in 2025 and excludes that income. No IRS
 * form holds these answers, so the taxpayer states each amount; the excluded
 * income itself is never a W-2 or 1099 fact, because it is not on Form 1040.
 *
 * Who is a bona fide resident: "Met the presence test, Did not have a tax home
 * outside of Puerto Rico, and Did not have a closer connection to the United
 * States or to a foreign country than you have to Puerto Rico"
 * (irs-1040s8-inst-2025::sec::bona-fide-residents-of-puerto-rico::b01). Cade
 * records the fact only when the answer is yes.
 *
 * Amounts are in U.S. dollars, the currency of Puerto Rico, for everyone on the
 * return.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface PuertoRicoResidenceFactValue {
  /*
   * Schedule 8812 line 2a, "Enter income from Puerto Rico that you excluded"
   * (irs-1040s8-face-2025::sec::face-part-i::b01): the income from Puerto Rico
   * sources that the residents leave off Form 1040, as it would be figured
   * there (a business at its net profit). 0 when none.
   */
  excludedIncome: number;
  /*
   * The same income as gross income, for the standard deduction: "If you
   * receive income from Puerto Rican sources that isn't subject to U.S. tax,
   * you must reduce your standard deduction" (Pub. 501, above). Wages,
   * interest and dividends as received; a business at its gross receipts
   * (Pub. 570, Table 4-1). 0 when none.
   */
  excludedGrossIncome: number;
  /*
   * Schedule 8812 line 21: "Withheld social security, Medicare, and Additional
   * Medicare taxes should be shown on Form(s) W-2, boxes 4 and 6, and Puerto
   * Rico Form(s) 499R-2/W-2PR, boxes 21 and 23"
   * (irs-1040s8-inst-2025::sec::line-21::b01). Box 21 of every Form
   * 499R-2/W-2PR of both spouses; 0 when none.
   */
  socialSecurityTaxWithheld: number;
  /* Box 23 of every Form 499R-2/W-2PR of both spouses; 0 when none. */
  medicareTaxWithheld: number;
}

const PUERTO_RICO_CATEGORY = "foreign";

export const PUERTO_RICO_RESIDENCE_KEY = "puerto_rico.residence";

/* The answers as stated: each amount is a number, or undefined while it is missing. */
export interface PuertoRicoResidence {
  key: string;
  excludedIncome: number | undefined;
  excludedGrossIncome: number | undefined;
  socialSecurityTaxWithheld: number | undefined;
  medicareTaxWithheld: number | undefined;
}

const amountOf = (value: Record<string, unknown>, field: keyof PuertoRicoResidenceFactValue) => {
  const amount = value[field];
  return typeof amount === "number" && Number.isFinite(amount) ? amount : undefined;
};

/* The fact, or undefined when no one on the return was a bona fide resident of Puerto Rico. */
export function getPuertoRicoResidence(
  facts: ReadonlyArray<FactRow>,
): PuertoRicoResidence | undefined {
  const row = facts.find(
    (fact) => fact.category === PUERTO_RICO_CATEGORY && fact.key === PUERTO_RICO_RESIDENCE_KEY,
  );
  if (row === undefined) return undefined;
  const value =
    typeof row.value === "object" && row.value !== null
      ? (row.value as Record<string, unknown>)
      : {};
  return {
    key: row.key,
    excludedIncome: amountOf(value, "excludedIncome"),
    excludedGrossIncome: amountOf(value, "excludedGrossIncome"),
    socialSecurityTaxWithheld: amountOf(value, "socialSecurityTaxWithheld"),
    medicareTaxWithheld: amountOf(value, "medicareTaxWithheld"),
  };
}
