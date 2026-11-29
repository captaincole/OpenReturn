/*
 * A contested foreign income tax and the election to claim a provisional credit
 * for it (Form 7204). "In general, you can't claim a credit for a contested
 * foreign income tax liability until the contest is resolved"; the election lets
 * the taxpayer claim it now and extends the time to assess
 * (irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05, ::b07, ::b08).
 *
 * One fact per contested tax: "If the same contest covers more than one foreign
 * income tax, a separate Form 7204 should be filed for each tax"
 * (irs-7204-inst-2025::sec::line-6c::b03). The amount is never stated here.
 * Each remittance of the tax is a stated foreign tax (foreignTax.ts, a
 * foreign_tax.<slug> fact) that Form 1116 already reads, and this fact names
 * those facts: Form 7204 line 6e takes their amounts in local currency and their
 * dates. A stated foreign tax for a later remittance of the same income states
 * grossIncome 0, so Form 1116 line 1a counts the income once.
 *
 * The election is its own answer (makeProvisionalCreditElectionKey): true files
 * Form 7204, false files none. It is never a default.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface ContestedForeignTaxValue {
  /* The stated foreign taxes (foreign_tax.<slug>) that remitted this tax: one for each remittance. */
  foreignTaxKeys: string[];
  /*
   * Line 6d: the two-letter code of the country or U.S. territory from
   * IRS.gov/CountryCodes ("GM" for Germany) (irs-7204-inst-2025::sec::line-6d::b01).
   * Line 6c uses it too.
   */
  countryCode: string;
  /* The ISO 4217 code of the local currency the tax was remitted in ("EUR"): line 6e's unit. */
  currency: string;
  /*
   * Line 6a: the nature of the contest, the type of foreign tax and the venue,
   * and the income the tax relates to (irs-7204-inst-2025::sec::line-6a::b01).
   */
  description: string;
  /*
   * Line 6b: the payor is "the taxpayer or a qualified business unit (QBU) or
   * controlled foreign corporation (CFC) of the taxpayer ... that remits the
   * contested foreign income tax" (irs-7204-inst-2025::sec::line-6b::b01). For
   * tax the taxpayer paid, the taxpayer's own name and number.
   */
  payorName: string;
  payorIdNumber: string;
}

export interface ContestedForeignTaxFact {
  key: string;
  value: Partial<ContestedForeignTaxValue>;
  /* The answers the form needs that the fact does not hold, by field name. */
  missing: string[];
}

const CONTEST_CATEGORY = "foreign";
const CONTEST_PREFIX = "contested_foreign_tax";
const ELECTION_SUFFIX = "provisional_credit_election";

export function makeContestedForeignTaxKey(slug: string): string {
  return `${CONTEST_PREFIX}.${slug}`;
}

export function isContestedForeignTaxKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === CONTEST_PREFIX && parts[1] !== "";
}

/* The election for one contested tax: a boolean fact next to the contest. */
export function makeProvisionalCreditElectionKey(contestKey: string): string {
  return `${contestKey}.${ELECTION_SUFFIX}`;
}

const isCapitalLetter = (character: string): boolean => character >= "A" && character <= "Z";

/* Line 6d takes a two-letter code; anything else is an answer still to give. */
export function isTwoLetterCode(code: string | undefined): boolean {
  return code !== undefined && code.length === 2 && [...code].every(isCapitalLetter);
}

const blank = (text: string | undefined): boolean => text === undefined || text.trim() === "";

export function missingContestAnswers(value: Partial<ContestedForeignTaxValue>): string[] {
  const needed: Array<[string, boolean]> = [
    ["foreignTaxKeys", (value.foreignTaxKeys ?? []).length === 0],
    ["countryCode", !isTwoLetterCode(value.countryCode)],
    ["currency", blank(value.currency)],
    ["description", blank(value.description)],
    ["payorName", blank(value.payorName)],
    ["payorIdNumber", blank(value.payorIdNumber)],
  ];
  return needed.filter(([, isMissing]) => isMissing).map(([name]) => name);
}

/* Every contested tax, in the order recorded: the order of the Forms 7204. */
export function getContestedForeignTaxFacts(
  facts: ReadonlyArray<FactRow>,
): ContestedForeignTaxFact[] {
  return facts
    .filter((row) => row.category === CONTEST_CATEGORY && isContestedForeignTaxKey(row.key))
    .map((row) => {
      const value = (row.value ?? {}) as Partial<ContestedForeignTaxValue>;
      return { key: row.key, value, missing: missingContestAnswers(value) };
    });
}
