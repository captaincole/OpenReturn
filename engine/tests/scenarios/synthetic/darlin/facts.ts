/*
 * A made-up couple (README.md): every name and amount is invented. The ranch
 * amounts are what Darlin states from the ranch's books. The W-2 and
 * 1099-INT amounts are boxes as the documents would print them.
 */

import {
  makeFarmFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  SPOUSE_KEYS,
  type FarmFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DARLIN_USER_ID = "darlin-integration";
export const DARLIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const VERBAL = "Verbal, 2026-12-01";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DARLIN_USER_ID,
  taxYear: DARLIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DARLIN = {
  firstName: "Darlin",
  lastName: "Quellbrook",
  ssn: "400-00-1725",
  street: "88 Little Goose Canyon Road",
  city: "Sheridan",
  state: "WY",
  zip: "82801",
};
const SPOUSE = { firstName: "Merise", lastName: "Quellbrook", ssn: "400-00-1726" };

const address = { line1: DARLIN.street, city: DARLIN.city, state: DARLIN.state, zip: DARLIN.zip };

/* Her salary as a county surveyor (made up). Wyoming has no income tax. */
const w2: W2FactValue = {
  owner: "spouse",
  employerName: "Sheridan County Public Works",
  employerEin: "00-0001727",
  employerAddress: { line1: "224 South Main Street", city: "Sheridan", state: "WY", zip: "82801" },
  employee: { firstName: SPOUSE.firstName, lastName: SPOUSE.lastName, ssn: SPOUSE.ssn, address },
  box1: 86000,
  box2: 6200,
  box3: 86000,
  box4: 5332,
  box5: 86000,
  box6: 1247,
};

/*
 * His cow-calf ranch (cash method, material participation). Calf prices fell
 * and a dry year doubled the hay bill: $52,000 of sales against $97,000 of
 * costs, a loss of $45,000 on Schedule F line 34.
 */
export const ranch: FarmFactValue = {
  owner: "taxpayer",
  activity: "Cow-calf ranch",
  code: "112111",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: false,
  productSales: 52000,
  expenses: {
    feed: 48000,
    veterinaryBreedingMedicine: 8500,
    gasolineFuelAndOil: 6000,
    repairs: 7500,
    insurance: 4000,
    taxes: 3000,
    rentOther: 20000,
  },
  newDepreciableProperty: false,
  allInvestmentAtRisk: true,
};

const interest: InterestFactValue = {
  payerName: "Bighorn Valley Credit Union",
  payerTin: "00-0001728",
  box1: 400,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DARLIN_USER_ID, taxYear: DARLIN_TAX_YEAR, suffix, value });

export const darlinFacts: TaxFactRow[] = [
  idFact("name.first", DARLIN.firstName),
  idFact("name.last", DARLIN.lastName),
  idFact("ssn", DARLIN.ssn),
  idFact("dob", "03/11/1980"),
  idFact("address.street", DARLIN.street),
  idFact("address.city", DARLIN.city),
  idFact("address.state", DARLIN.state),
  idFact("address.zip", DARLIN.zip),
  idFact("occupation", "Rancher"),
  idFact("phone", "307-555-0172"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, `${VERBAL}: spouse's name.`),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, `${VERBAL}: spouse's name.`),
  fact("identity", SPOUSE_KEYS.occupation, "County surveyor", `${VERBAL}: spouse's occupation.`),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, `${VERBAL}: spouse's SSN.`),
  fact("identity", SPOUSE_KEYS.dob, "09/27/1982", `${VERBAL}: spouse's date of birth.`),
  fact("wages", makeW2FactKey("sheridan-county"), w2, "W-2 from Sheridan County Public Works."),
  fact(
    "self_employment",
    makeFarmFactKey("quellbrook-ranch"),
    ranch,
    `${VERBAL}: the ranch's books.`,
  ),
  fact(
    "investment_income",
    makeInterestFactKey("bighorn-valley-cu"),
    interest,
    "1099-INT from Bighorn Valley Credit Union.",
  ),
];
