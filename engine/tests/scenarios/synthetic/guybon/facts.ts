/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the W-2s would print them.
 * Guybon's W-2 is a railroad employer's: boxes 3 to 6 are empty, and box 14
 * holds the railroad retirement (RRTA) amounts with the labels the W-2
 * instructions give (irs-w2w3-inst-2025::sec::the-tax-cuts-and-jobs-act-of-2017-public-law::b13).
 */

import { SPOUSE_KEYS, makeW2FactKey, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GUYBON_USER_ID = "guybon-integration";
export const GUYBON_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GUYBON_USER_ID,
  taxYear: GUYBON_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const GUYBON = {
  firstName: "Guybon",
  lastName: "Marrack",
  ssn: "400-00-8959",
  street: "2208 Haltom Ridge Road",
  city: "Fort Worth",
  state: "TX",
  zip: "76117",
};

export const CORINNE = { firstName: "Corinne", lastName: "Marrack", ssn: "400-00-8960" };

const address = { line1: GUYBON.street, city: GUYBON.city, state: GUYBON.state, zip: GUYBON.zip };

/*
 * Guybon's W-2 from a made-up railroad. RRTA compensation $260,000 ($8,000 of it
 * a 401(k) deferral, so box 1 is $252,000). Tier 1 tax: 6.2% of the $176,100
 * base, $10,918.20. Tier 2 tax: 4.9% of $130,500, $6,394.50. Medicare tax: 1.45%
 * of $260,000, $3,770. Additional Medicare Tax: 0.9% of the $60,000 over
 * $200,000, $540.
 */
export const guybonW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Brazos Plains Railway Company",
  employerEin: "00-0008959",
  employerAddress: {
    line1: "900 Terminal Yard Drive",
    city: "Fort Worth",
    state: "TX",
    zip: "76106",
  },
  employee: { firstName: GUYBON.firstName, lastName: GUYBON.lastName, ssn: GUYBON.ssn, address },
  box1: 252000,
  box2: 55000,
  box12: [{ code: "D", amount: 8000 }],
  box13: { retirementPlan: true },
  box14: [
    { label: "RRTA compensation", amount: 260000 },
    { label: "Tier 1 tax", amount: 10918.2 },
    { label: "Tier 2 tax", amount: 6394.5 },
    { label: "Medicare tax", amount: 3770 },
    { label: "Additional Medicare Tax", amount: 540 },
  ],
};

/*
 * Corinne's W-2 from a made-up analytics firm. Medicare wages $280,000 ($10,000
 * of 401(k) deferral is in boxes 3 and 5, not box 1). Box 6: 1.45% of $280,000
 * plus 0.9% of the $80,000 over $200,000, $4,060 + $720 = $4,780.
 */
export const corinneW2: W2FactValue = {
  owner: "spouse",
  employerName: "Trinity Bend Analytics LLC",
  employerEin: "00-0008960",
  employerAddress: {
    line1: "415 Throckmorton Street",
    city: "Fort Worth",
    state: "TX",
    zip: "76102",
  },
  employee: { firstName: CORINNE.firstName, lastName: CORINNE.lastName, ssn: CORINNE.ssn, address },
  box1: 270000,
  box2: 60000,
  box3: 176100,
  box4: 10918.2,
  box5: 280000,
  box6: 4780,
  box12: [{ code: "D", amount: 10000 }],
  box13: { retirementPlan: true },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GUYBON_USER_ID, taxYear: GUYBON_TAX_YEAR, suffix, value });

export const guybonFacts: TaxFactRow[] = [
  idFact("name.first", GUYBON.firstName),
  idFact("name.last", GUYBON.lastName),
  idFact("ssn", GUYBON.ssn),
  idFact("dob", "07/14/1979"),
  idFact("address.street", GUYBON.street),
  idFact("address.city", GUYBON.city),
  idFact("address.state", GUYBON.state),
  idFact("address.zip", GUYBON.zip),
  idFact("occupation", "Locomotive engineer"),
  idFact("phone", "817-555-0159"),
  fact("identity", SPOUSE_KEYS.firstName, CORINNE.firstName, "Stated by Guybon."),
  fact("identity", SPOUSE_KEYS.lastName, CORINNE.lastName, "Stated by Guybon."),
  fact("identity", SPOUSE_KEYS.occupation, "Data engineer", "Stated by Guybon."),
  fact("identity", SPOUSE_KEYS.ssn, CORINNE.ssn, "Corinne's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "02/03/1981", "Stated by Corinne."),
  fact(
    "wages",
    makeW2FactKey("brazos-plains-railway"),
    guybonW2,
    "W-2 from Brazos Plains Railway.",
  ),
  fact(
    "wages",
    makeW2FactKey("trinity-bend-analytics"),
    corinneW2,
    "W-2 from Trinity Bend Analytics.",
  ),
];
