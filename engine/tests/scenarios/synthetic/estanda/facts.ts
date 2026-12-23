/*
 * A made-up couple (README.md): every name and amount is invented. The W-2 and
 * 1099-INT amounts are boxes as the documents would print them.
 */

import {
  makeInterestFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  SPOUSE_KEYS,
  type InterestFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ESTANDA_USER_ID = "estanda-integration";
export const ESTANDA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-22T00:00:00Z";
const VERBAL = "Verbal, 2026-12-22";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ESTANDA_USER_ID,
  taxYear: ESTANDA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const ESTANDA = {
  firstName: "Estanda",
  lastName: "Marrowby",
  ssn: "400-00-9660",
  street: "417 Juniper Hill Drive",
  city: "Carson City",
  state: "NV",
  zip: "89701",
};
const SPOUSE = { firstName: "Corvane", lastName: "Marrowby", ssn: "400-00-9661" };

const address = {
  line1: ESTANDA.street,
  city: ESTANDA.city,
  state: ESTANDA.state,
  zip: ESTANDA.zip,
};

/* Estanda's salary. The employer has no retirement plan. */
const estandaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Silver Basin Engineering",
  employerEin: "00-0009662",
  employerAddress: {
    line1: "90 East Musser Street",
    city: "Carson City",
    state: "NV",
    zip: "89701",
  },
  employee: { firstName: ESTANDA.firstName, lastName: ESTANDA.lastName, ssn: ESTANDA.ssn, address },
  box1: 109000,
  box2: 9800,
  box3: 109000,
  box4: 6758,
  box5: 109000,
  box6: 1580.5,
};

/* Corvane's part-time pay, with a 401(k) plan at work (box 13) and $1,000 deferred to it (code D). */
const corvaneW2: W2FactValue = {
  owner: "spouse",
  employerName: "Eagle Valley Library Foundation",
  employerEin: "00-0009663",
  employerAddress: {
    line1: "900 North Roop Street",
    city: "Carson City",
    state: "NV",
    zip: "89701",
  },
  employee: { firstName: SPOUSE.firstName, lastName: SPOUSE.lastName, ssn: SPOUSE.ssn, address },
  box1: 24000,
  box2: 2300,
  box3: 25000,
  box4: 1550,
  box5: 25000,
  box6: 362.5,
  box12: [{ code: "D", amount: 1000 }],
  box13: { retirementPlan: true },
};

const interest: InterestFactValue = {
  payerName: "Washoe Credit Union",
  payerTin: "00-0009664",
  box1: 615,
};

/* Corvane's first IRA. Estanda put nothing in an IRA. */
const corvaneIra: TraditionalIraFactValue = { contributions: 8000 };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ESTANDA_USER_ID, taxYear: ESTANDA_TAX_YEAR, suffix, value });

export const estandaFacts: TaxFactRow[] = [
  idFact("name.first", ESTANDA.firstName),
  idFact("name.last", ESTANDA.lastName),
  idFact("ssn", ESTANDA.ssn),
  idFact("dob", "05/19/1981"),
  idFact("address.street", ESTANDA.street),
  idFact("address.city", ESTANDA.city),
  idFact("address.state", ESTANDA.state),
  idFact("address.zip", ESTANDA.zip),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "775-555-0166"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, `${VERBAL}: spouse's name.`),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, `${VERBAL}: spouse's name.`),
  fact("identity", SPOUSE_KEYS.occupation, "Archivist", `${VERBAL}: spouse's occupation.`),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, `${VERBAL}: spouse's SSN.`),
  fact("identity", SPOUSE_KEYS.dob, "08/02/1972", `${VERBAL}: spouse's date of birth.`),
  fact("wages", makeW2FactKey("silver-basin"), estandaW2, "W-2 from Silver Basin Engineering."),
  fact(
    "wages",
    makeW2FactKey("eagle-valley-library"),
    corvaneW2,
    "W-2 from Eagle Valley Library Foundation.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("washoe-credit-union"),
    interest,
    "1099-INT from Washoe Credit Union.",
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("spouse"),
    corvaneIra,
    `${VERBAL}: Corvane put $8,000 in a traditional IRA for 2025.`,
  ),
];
