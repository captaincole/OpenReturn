/*
 * A made-up head of household (README.md): every name and amount is invented.
 * No input documents: the W-2 is the boxes as the document would print them,
 * and the Trump account and paid preparer answers are what Chesa states.
 */

import {
  TRUMP_ACCOUNT_PAID_PREPARER_KEY,
  makeDependentFactKey,
  makeTrumpAccountElectionFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type TrumpAccountElectionFactValue,
  type TrumpAccountPaidPreparerFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CHESA_USER_ID = "chesa-integration";
export const CHESA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CHESA_USER_ID,
  taxYear: CHESA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CHESA = {
  firstName: "Chesa",
  middleInitial: "L",
  middleName: "Lenore",
  lastName: "Varrow",
  ssn: "400-00-4560",
  dob: "02/11/1994",
  street: "1508 Magnolia Bend Drive",
  city: "Tallahassee",
  county: "Leon",
  state: "FL",
  zip: "32308",
  phone: "850-555-0163",
  email: "chesa.varrow@example.com",
};

const address = { line1: CHESA.street, city: CHESA.city, state: CHESA.state, zip: CHESA.zip };

// Chesa's W-2 from Apalachee Dental Group (made up).
const chesaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Apalachee Dental Group PA",
  employerEin: "00-0004560",
  employerAddress: {
    line1: "300 Thomasville Road",
    city: "Tallahassee",
    state: "FL",
    zip: "32303",
  },
  employee: { firstName: CHESA.firstName, lastName: CHESA.lastName, ssn: CHESA.ssn, address },
  box1: 54000,
  box2: 3200,
  box3: 54000,
  box4: 3348,
  box5: 54000,
  box6: 783,
};

// Tobin, born June 3, 2025, in the home since birth: Chesa's dependent.
export const TOBIN: DependentFactValue = {
  firstName: "Tobin",
  lastName: "Varrow",
  ssn: "400-00-4561",
  relationship: "Son",
  dob: "06/03/2025",
  monthsLivedWithYou: 7,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};

export const TOBIN_SLUG = "tobin-varrow";

/*
 * Tobin: Chesa opens his account and elects the $1,000 pilot program
 * contribution. He is a U.S. citizen, Chesa expects him to be her qualifying
 * child for 2026, and no Trump account or pilot election was made for him before.
 */
export const TOBIN_ELECTION: TrumpAccountElectionFactValue = {
  middleName: "Rhys",
  openAccount: true,
  priorAccountElection: false,
  pilotContribution: true,
  usCitizen: true,
  anticipatedQualifyingChild: true,
  priorPilotElection: false,
  livesWithYou: true,
};

/* Chesa pays a self-employed preparer to prepare her return and Form 4547. */
export const MARLOW: TrumpAccountPaidPreparerFactValue = {
  name: "Odessa Marlow",
  ptin: "P01234560",
  selfEmployed: true,
  firmName: "Marlow Tax Service",
  firmEin: "00-0004562",
  firmAddress: "210 West Gaines Street, Tallahassee, FL 32301",
  firmPhone: "850-555-0142",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CHESA_USER_ID, taxYear: CHESA_TAX_YEAR, suffix, value });

const STATED = "Stated by Chesa.";

export const chesaFacts: TaxFactRow[] = [
  idFact("name.first", CHESA.firstName),
  idFact("name.middle_initial", CHESA.middleInitial),
  // Form 4547 Part I prints the full middle name, as on her social security card.
  idFact("name.middle", CHESA.middleName),
  idFact("name.last", CHESA.lastName),
  idFact("ssn", CHESA.ssn),
  idFact("dob", CHESA.dob),
  idFact("address.street", CHESA.street),
  idFact("address.city", CHESA.city),
  idFact("address.county", CHESA.county),
  idFact("address.state", CHESA.state),
  idFact("address.zip", CHESA.zip),
  idFact("occupation", "Dental hygienist"),
  idFact("phone", CHESA.phone),
  idFact("email", CHESA.email),
  fact("wages", makeW2FactKey("apalachee-dental"), chesaW2, "W-2 from Apalachee Dental Group."),
  fact("dependents", makeDependentFactKey(TOBIN_SLUG), TOBIN, STATED),
  fact(
    "dependents",
    makeTrumpAccountElectionFactKey(TOBIN_SLUG),
    TOBIN_ELECTION,
    `${STATED} Open Tobin's Trump account and take the pilot program contribution.`,
  ),
  fact(
    "other",
    TRUMP_ACCOUNT_PAID_PREPARER_KEY,
    MARLOW,
    "Stated by Chesa from her preparer's engagement letter.",
  ),
];
