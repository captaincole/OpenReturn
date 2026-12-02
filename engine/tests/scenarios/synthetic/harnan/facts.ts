/*
 * A made-up married couple in Puerto Rico (README.md): every name and amount
 * is invented. No input documents: the facts are the boxes as the documents
 * would print them, and the answers the couple states.
 */

import {
  EIC_KEYS,
  PUERTO_RICO_RESIDENCE_KEY,
  SPOUSE_KEYS,
  makeDependentFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type PuertoRicoResidenceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HARNAN_USER_ID = "harnan-integration";
export const HARNAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const MADE_UP = "synthetic (made up for this scenario)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HARNAN_USER_ID,
  taxYear: HARNAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const HARNAN = { firstName: "Harnan", lastName: "Quillmar", ssn: "400-00-8812" };
export const YSOLDE = { firstName: "Ysolde", lastName: "Quillmar", ssn: "400-00-8813" };
const HOME = { line1: "27 Calle Los Almendros", city: "Caguas", state: "PR", zip: "00725" };

/*
 * Harnan's W-2 from a made-up U.S. government office in Puerto Rico. Pay from
 * the United States is not excluded: "It does, however, include any income
 * you received for your services as an employee of the United States"
 * (irs-pub-501-2025::sec::residents-of-puerto-rico::b01).
 */
const harnanW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Caribbean Reef Survey Office (made up)",
  employerEin: "00-0008812",
  employerAddress: { line1: "400 Avenida del Puerto", city: "San Juan", state: "PR", zip: "00901" },
  employee: { ...HARNAN, address: HOME },
  box1: 18000,
  box2: 500,
  box3: 18000,
  box4: 1116,
  box5: 18000,
  box6: 261,
};

/*
 * The Puerto Rico income they exclude: Ysolde's wages from a made-up clinic
 * in Caguas on Form 499R-2/W-2PR ($24,000; box 21 $1,488, box 23 $348) and
 * $600 of interest from a made-up Puerto Rico cooperative.
 */
const residence: PuertoRicoResidenceFactValue = {
  excludedIncome: 24600,
  excludedGrossIncome: 24600,
  socialSecurityTaxWithheld: 1488,
  medicareTaxWithheld: 348,
};

const child = (
  firstName: string,
  ssn: string,
  dob: string,
  relationship: string,
): DependentFactValue => ({
  firstName,
  lastName: "Quillmar",
  ssn,
  relationship,
  dob,
  monthsLivedWithYou: 12,
  // Puerto Rico is not in the United States for these questions (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12).
  livedInUs: false,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HARNAN_USER_ID, taxYear: HARNAN_TAX_YEAR, suffix, value });

const IDENTITY: TaxFactRow[] = [
  idFact("name.first", HARNAN.firstName),
  idFact("name.last", HARNAN.lastName),
  idFact("ssn", HARNAN.ssn),
  idFact("dob", "06/21/1987"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("occupation", "Survey technician"),
  idFact("phone", "787-555-0188"),
  fact("identity", SPOUSE_KEYS.firstName, YSOLDE.firstName, MADE_UP),
  fact("identity", SPOUSE_KEYS.lastName, YSOLDE.lastName, MADE_UP),
  fact("identity", SPOUSE_KEYS.occupation, "Clinic nurse", MADE_UP),
  fact("identity", SPOUSE_KEYS.ssn, YSOLDE.ssn, MADE_UP),
  fact("identity", SPOUSE_KEYS.dob, "02/09/1989", MADE_UP),
];

const CHILDREN: TaxFactRow[] = [
  fact(
    "dependents",
    makeDependentFactKey("mirela-quillmar"),
    child("Mirela", "400-00-8814", "10/03/2015", "Daughter"),
    MADE_UP,
  ),
  fact(
    "dependents",
    makeDependentFactKey("tobin-quillmar"),
    child("Tobin", "400-00-8815", "04/27/2019", "Son"),
    MADE_UP,
  ),
  // Seventeen at the end of 2025: the credit for other dependents, not the child tax credit.
  fact(
    "dependents",
    makeDependentFactKey("arlen-quillmar"),
    child("Arlen", "400-00-8816", "03/14/2008", "Son"),
    MADE_UP,
  ),
];

export const harnanFacts: TaxFactRow[] = [
  ...IDENTITY,
  fact("wages", makeW2FactKey("caribbean-reef-survey"), harnanW2, `Harnan's W-2, ${MADE_UP}.`),
  fact(
    "foreign",
    PUERTO_RICO_RESIDENCE_KEY,
    residence,
    `Stated by the couple: bona fide residents of Puerto Rico all of 2025; Ysolde's Form 499R-2/W-2PR and the cooperative's interest statement, ${MADE_UP}.`,
  ),
  ...CHILDREN,
  fact("other", EIC_KEYS.nonresidentAlien, false, `Verbal: both U.S. citizens, ${MADE_UP}.`),
  fact("other", EIC_KEYS.mainHomeInUs, false, `Verbal: lived in Caguas, PR all year, ${MADE_UP}.`),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, `Verbal: never denied the EIC, ${MADE_UP}.`),
  fact("other", EIC_KEYS.barredByIrs, false, `Verbal: no IRS ban on the EIC, ${MADE_UP}.`),
];
