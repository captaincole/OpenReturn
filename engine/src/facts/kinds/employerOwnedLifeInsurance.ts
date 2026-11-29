/*
 * Form 8925: a policyholder's employer-owned life insurance contracts. "Every
 * policyholder owning one or more employer-owned life insurance contracts
 * issued after August 17, 2006, must file Form 8925 for each tax year the
 * contract(s) is owned" (irs-8925-form-2025::sec::form-8925-rev-9-2017-page-2::b01).
 * A policyholder owns the contract, is in a trade or business that employs the
 * insured, and is a beneficiary of the contract
 * (irs-8925-form-2025::sec::general-instructions::b02).
 *
 * One fact per policyholder on the return: the sole proprietor (the taxpayer or,
 * on a joint return, the spouse). Each fact is one Form 8925. The taxpayer states
 * every answer from the business's records ("You must keep adequate records to
 * support the information reported on Form 8925", when-to-file::b01). A contract
 * issued after August 17, 2006 in a section 1035 exchange for a contract issued
 * before August 18, 2006 is left out of every count, unless a material change
 * made it a new contract (form-8925-rev-9-2017-page-2::b01).
 *
 * The death benefits of such a contract are not on this fact: the engine does
 * not compute the income a policyholder has from them (federal/8925/QUESTIONS.md).
 */

type FactRow = { key: string; value: unknown; category: string };

export interface EmployerOwnedLifeInsuranceFactValue {
  /* The policyholder: the sole proprietor who owns the contracts. */
  owner: "taxpayer" | "spouse";
  /* "Enter the policyholder's trade or business activity" (type-of-business::b01). */
  typeOfBusiness: string;
  /* Line 1: the number of employees the policyholder had at the end of the tax year. */
  employeesAtYearEnd: number;
  /*
   * Line 2: the employees counted on line 1 who were insured at the end of the
   * tax year under the policyholder's contracts issued after August 17, 2006.
   * Both people insured under a contract on two joint lives count
   * (general-instructions::b02).
   */
  employeesInsured: number;
  /*
   * Line 3: the total amount of employer-owned life insurance in force at the
   * end of the tax year on the employees counted on line 2, in dollars.
   */
  insuranceInForce: number;
  /*
   * Line 4b: the employees counted on line 2 for whom the policyholder does not
   * have a valid consent (line-4a::b01). 0 answers line 4a "Yes".
   */
  employeesWithoutValidConsent: number;
}

export interface EmployerOwnedLifeInsuranceFact {
  key: string;
  value: EmployerOwnedLifeInsuranceFactValue;
}

const EOLI_CATEGORY = "other";
const EOLI_PREFIX = "employer_owned_life_insurance.";

export function makeEmployerOwnedLifeInsuranceFactKey(policyholderSlug: string): string {
  return `${EOLI_PREFIX}${policyholderSlug}`;
}

export function isEmployerOwnedLifeInsuranceFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === EOLI_PREFIX && parts[1] !== "";
}

/* Every policyholder's fact, in the order recorded: the order of the Forms 8925. */
export function getEmployerOwnedLifeInsuranceFacts(
  facts: ReadonlyArray<FactRow>,
): EmployerOwnedLifeInsuranceFact[] {
  return facts
    .filter((row) => row.category === EOLI_CATEGORY && isEmployerOwnedLifeInsuranceFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as EmployerOwnedLifeInsuranceFactValue }));
}
