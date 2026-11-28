/*
 * Made-up taxpayers (README.md): a young married couple filing jointly in
 * Fresno, California, with a three-year-old son. She was in California foster
 * care as a teenager. One W-2; they rent. They file Form 540 2EZ, and FTB 3514
 * gives the EITC, the Young Child Tax Credit and the Foster Youth Tax Credit.
 * Every name, number and address is invented. No document has a PDF: the W-2
 * is a form Cade already reads, and the rest are stated answers.
 */

import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_EITC_KEYS,
  CA_RENTERS_CREDIT_KEY,
  EIC_KEYS,
  SPOUSE_KEYS,
  makeDependentFactKey,
  makeW2FactKey,
  type CaRentersCreditFactValue,
  type DependentFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CHESMAL_USER_ID = "chesmal-synthetic";
export const CHESMAL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "1938 Olive Grove Ave", city: "Fresno", state: "CA", zip: "93703" };
const TAXPAYER = { firstName: "Chesmal", lastName: "Arvenna", ssn: "400-00-0531" };
const SPOUSE = { firstName: "Teodor", lastName: "Arvenna", ssn: "400-00-0532" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CHESMAL_USER_ID,
  taxYear: CHESMAL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CHESMAL_USER_ID, taxYear: CHESMAL_TAX_YEAR, suffix, value });

/* Chesmal's W-2: a grocery store clerk. */
const groceryW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Tower District Market",
  employerEin: "12-3456793",
  employerAddress: { line1: "620 E Olive Ave", city: "Fresno", state: "CA", zip: "93728" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 21500,
  box2: 0,
  box3: 21500,
  box4: 1333,
  box5: 21500,
  box6: 311.75,
  box14: [{ label: "CA SDI", amount: 258 }],
  box15: "CA",
  box16: 21500,
  box17: 45,
};

const son: DependentFactValue = {
  firstName: "Pell",
  lastName: TAXPAYER.lastName,
  ssn: "400-00-0533",
  relationship: "Son",
  dob: "06/30/2022",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};

/* They rented their apartment all year; no one claimed the homeowner's exemption. */
const rentersRecord: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

const identity = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "02/17/2002"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Grocery clerk"),
  idFact("phone", "559-555-0193"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.occupation, "Student", "Verbal: spouse's occupation."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Verbal: spouse's SSN."),
  fact("identity", SPOUSE_KEYS.dob, "11/05/2001", "Verbal: spouse's date of birth."),
];

const answers = [
  fact(
    "wages",
    makeW2FactKey("tower-district-market"),
    groceryW2,
    "W-2 from Tower District Market.",
  ),
  fact(
    "dependents",
    makeDependentFactKey("pell-arvenna"),
    son,
    "Verbal: son, lived at home all year.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: Medi-Cal all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "Verbal: no one can claim her."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, false, "Verbal: no one can claim him."),
  fact(
    "other",
    CA_RENTERS_CREDIT_KEY,
    rentersRecord,
    "Verbal: the Renter's Credit Qualification Record.",
  ),
  fact("other", EIC_KEYS.nonresidentAlien, false, "Verbal: both U.S. citizens."),
  fact("other", EIC_KEYS.mainHomeInUs, true, "Verbal: lived in Fresno all year."),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, "Verbal: never denied the EIC."),
  fact("other", EIC_KEYS.barredByIrs, false, "Verbal: no IRS notice."),
  fact(
    "other",
    CA_EITC_KEYS.ftbDisallowedEarlierYear,
    false,
    "Verbal: never disallowed by the FTB.",
  ),
  fact(
    "other",
    CA_EITC_KEYS.fosterYouthTaxpayer,
    true,
    "Verbal: in Fresno County foster care from 14 to 18.",
  ),
  fact("other", CA_EITC_KEYS.cdssConsentTaxpayer, true, "Verbal: consents to the CDSS check."),
  fact("other", CA_EITC_KEYS.fosterYouthSpouse, false, "Verbal: Teodor was never in foster care."),
];

export const chesmalFacts: TaxFactRow[] = [...identity, ...answers];
