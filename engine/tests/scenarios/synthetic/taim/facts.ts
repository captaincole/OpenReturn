/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the W-2s are the boxes as the documents would print them,
 * and the Trump account answers are what Taim states.
 */

import {
  SPOUSE_KEYS,
  makeDependentFactKey,
  makeTrumpAccountElectionFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type TrumpAccountElectionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TAIM_USER_ID = "taim-integration";
export const TAIM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TAIM_USER_ID,
  taxYear: TAIM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TAIM = {
  firstName: "Taim",
  middleInitial: "R",
  middleName: "Rowan",
  lastName: "Brenwick",
  ssn: "400-00-4547",
  dob: "05/21/1988",
  street: "4120 Cottonwood Ridge Road",
  apartment: "Apt 12",
  city: "Waco",
  county: "McLennan",
  state: "TX",
  zip: "76710",
  phone: "254-555-0147",
  email: "taim.brenwick@example.com",
};

export const ILSE = { firstName: "Ilse", lastName: "Brenwick", ssn: "400-00-4546" };

const address = { line1: TAIM.street, city: TAIM.city, state: TAIM.state, zip: TAIM.zip };

// Taim's W-2 from Brazos Valley Surveying (made up).
const taimW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Brazos Valley Surveying LLC",
  employerEin: "00-0004547",
  employerAddress: { line1: "900 Austin Avenue", city: "Waco", state: "TX", zip: "76701" },
  employee: { firstName: TAIM.firstName, lastName: TAIM.lastName, ssn: TAIM.ssn, address },
  box1: 72000,
  box2: 5100,
  box3: 72000,
  box4: 4464,
  box5: 72000,
  box6: 1044,
};

// Ilse's W-2 from Lake Brazos Public Library (made up).
const ilseW2: W2FactValue = {
  owner: "spouse",
  employerName: "Lake Brazos Public Library",
  employerEin: "00-0004546",
  employerAddress: { line1: "1717 Austin Avenue", city: "Waco", state: "TX", zip: "76701" },
  employee: { firstName: ILSE.firstName, lastName: ILSE.lastName, ssn: ILSE.ssn, address },
  box1: 38000,
  box2: 1900,
  box3: 38000,
  box4: 2356,
  box5: 38000,
  box6: 551,
};

// Nell, born April 17, 2025, in the home since birth: the couple's dependent.
export const NELL: DependentFactValue = {
  firstName: "Nell",
  lastName: "Brenwick",
  ssn: "400-00-4548",
  relationship: "Daughter",
  dob: "04/17/2025",
  monthsLivedWithYou: 9,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};

export const NELL_SLUG = "nell-brenwick";
export const CORIN_SLUG = "corin-brenwick";

/*
 * Nell: Taim opens her account and elects the $1,000 pilot program
 * contribution. She is a U.S. citizen, Taim expects her to be his qualifying
 * child for 2026, and no Trump account or pilot election was made for her before.
 */
export const NELL_ELECTION: TrumpAccountElectionFactValue = {
  middleName: "Avery",
  openAccount: true,
  priorAccountElection: false,
  pilotContribution: true,
  usCitizen: true,
  anticipatedQualifyingChild: true,
  priorPilotElection: false,
  livesWithYou: true,
};

/*
 * Corin, 12, Taim's son from an earlier relationship, lives with his mother in
 * Temple and is her dependent, not Taim's. Taim is his parent and he has no
 * legal guardian, so Taim may open his account; no Trump account election was
 * filed for him before. Corin was born in 2013: no pilot program contribution.
 */
export const CORIN_ELECTION: TrumpAccountElectionFactValue = {
  middleName: "Ashford",
  openAccount: true,
  priorAccountElection: false,
  authorizedToOpen: true,
  pilotContribution: false,
  livesWithYou: false,
  address: {
    street: "88 Larkspur Court",
    apartment: "Unit 3",
    city: "Temple",
    county: "Bell",
    state: "TX",
    zip: "76502",
  },
  child: {
    firstName: "Corin",
    lastName: "Brenwick",
    ssn: "400-00-4549",
    dob: "08/09/2013",
    relationship: "Son",
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TAIM_USER_ID, taxYear: TAIM_TAX_YEAR, suffix, value });

const STATED = "Stated by Taim.";

export const taimFacts: TaxFactRow[] = [
  idFact("name.first", TAIM.firstName),
  idFact("name.middle_initial", TAIM.middleInitial),
  // Form 4547 Part I prints the full middle name, as on his social security card.
  idFact("name.middle", TAIM.middleName),
  idFact("name.last", TAIM.lastName),
  idFact("ssn", TAIM.ssn),
  idFact("dob", TAIM.dob),
  idFact("address.street", TAIM.street),
  idFact("address.apt", TAIM.apartment),
  idFact("address.city", TAIM.city),
  idFact("address.county", TAIM.county),
  idFact("address.state", TAIM.state),
  idFact("address.zip", TAIM.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", TAIM.phone),
  idFact("email", TAIM.email),
  fact("identity", SPOUSE_KEYS.firstName, ILSE.firstName, STATED),
  fact("identity", SPOUSE_KEYS.lastName, ILSE.lastName, STATED),
  fact("identity", SPOUSE_KEYS.ssn, ILSE.ssn, STATED),
  fact("identity", SPOUSE_KEYS.dob, "10/02/1990", STATED),
  fact("identity", SPOUSE_KEYS.occupation, "Librarian", STATED),
  fact("wages", makeW2FactKey("brazos-valley"), taimW2, "W-2 from Brazos Valley Surveying."),
  fact("wages", makeW2FactKey("lake-brazos"), ilseW2, "W-2 from Lake Brazos Public Library."),
  fact("dependents", makeDependentFactKey(NELL_SLUG), NELL, STATED),
  fact(
    "dependents",
    makeTrumpAccountElectionFactKey(NELL_SLUG),
    NELL_ELECTION,
    `${STATED} Open Nell's Trump account and take the pilot program contribution.`,
  ),
  fact(
    "dependents",
    makeTrumpAccountElectionFactKey(CORIN_SLUG),
    CORIN_ELECTION,
    `${STATED} Open Corin's Trump account; Corin lives with his mother in Temple.`,
  ),
];
