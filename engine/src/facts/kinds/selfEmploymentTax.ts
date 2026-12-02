/*
 * Schedule SE answers that no document prints, as the taxpayer states them. They
 * belong to the person with self-employment income on Schedule SE, the taxpayer
 * (a spouse's Schedule SE is not modeled). Each key is optional: absent means
 * none (no church employee income, no Form 4361, the regular method).
 *
 * - Church employee income (line 5a): wages "as an employee (other than as a
 *   minister, member of a religious order, or Christian Science practitioner) of
 *   a church or qualified church-controlled organization that has a certificate
 *   in effect electing an exemption from employer social security and Medicare
 *   taxes" (irs-1040sse-inst-2025::sec::employees-of-churches-and-church::b01).
 *   The W-2 shows them in box 1, with nothing in box 3; the fact states the amount.
 * - Form 4361 (line A): the IRS approved the person's exemption from SE tax on
 *   ministerial earnings (irs-1040sse-inst-2025::sec::ministers-members-of-religious-orders-and::b01).
 *   The exempt businesses are the Schedule C business facts whose profit is those
 *   ministerial earnings; Schedule SE line 2 leaves them out.
 * - The optional methods (Part II): the person elects the farm or the nonfarm
 *   optional method (irs-1040sse-inst-2025::sec::instructions-for-part-ii::b02 to ::b05).
 *   The nonfarm method also needs two answers about earlier years: net earnings
 *   of $400 or more in 2 of the 3 years before 2025, and the number of earlier
 *   years the method was used (5 at most in a lifetime).
 */

type FactRow = { key: string; value: unknown; category: string };

export const SELF_EMPLOYMENT_TAX_KEYS = {
  /* Line 5a: a number, the church employee income in dollars and cents. */
  churchEmployeeIncome: "self_employment.church_employee_income",
  /* Line A: a boolean, true when the IRS approved the person's Form 4361. */
  form4361Approved: "self_employment.form_4361_approved",
  /* Line 2: the business fact keys whose profit is ministerial earnings exempt under Form 4361; [] for none. */
  form4361ExemptBusinesses: "self_employment.form_4361_exempt_businesses",
  /* Line 15: a boolean, true when the person elects the farm optional method. */
  farmOptionalMethod: "self_employment.farm_optional_method",
  /* Line 17: a boolean, true when the person elects the nonfarm optional method. */
  nonfarmOptionalMethod: "self_employment.nonfarm_optional_method",
  /* A boolean: net earnings from self-employment of $400 or more in 2 of 2022, 2023 and 2024. */
  regularlySelfEmployed: "self_employment.regularly_self_employed",
  /* A number: the earlier years in which the person used the nonfarm optional method. */
  nonfarmOptionalPriorYears: "self_employment.nonfarm_optional_method_prior_years",
} as const;

const SELF_EMPLOYMENT_CATEGORY = "self_employment";

export interface SelfEmploymentTaxAnswers {
  churchEmployeeIncome?: number;
  form4361Approved?: boolean;
  form4361ExemptBusinesses?: string[];
  farmOptionalMethod?: boolean;
  nonfarmOptionalMethod?: boolean;
  regularlySelfEmployed?: boolean;
  nonfarmOptionalPriorYears?: number;
}

const valueOf = (facts: ReadonlyArray<FactRow>, key: string): unknown =>
  facts.find((fact) => fact.category === SELF_EMPLOYMENT_CATEGORY && fact.key === key)?.value;

const asNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const asBoolean = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

const asKeyList = (value: unknown): string[] | undefined =>
  Array.isArray(value) && value.every((key) => typeof key === "string") ? value : undefined;

/* The stated answers; a value of the wrong type reads as not stated. */
export function readSelfEmploymentTaxAnswers(
  facts: ReadonlyArray<FactRow>,
): SelfEmploymentTaxAnswers {
  const keys = SELF_EMPLOYMENT_TAX_KEYS;
  return {
    churchEmployeeIncome: asNumber(valueOf(facts, keys.churchEmployeeIncome)),
    form4361Approved: asBoolean(valueOf(facts, keys.form4361Approved)),
    form4361ExemptBusinesses: asKeyList(valueOf(facts, keys.form4361ExemptBusinesses)),
    farmOptionalMethod: asBoolean(valueOf(facts, keys.farmOptionalMethod)),
    nonfarmOptionalMethod: asBoolean(valueOf(facts, keys.nonfarmOptionalMethod)),
    regularlySelfEmployed: asBoolean(valueOf(facts, keys.regularlySelfEmployed)),
    nonfarmOptionalPriorYears: asNumber(valueOf(facts, keys.nonfarmOptionalPriorYears)),
  };
}
