/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: the W-2 is its boxes as the form would print them, and the
 * REMIC amounts are the year's totals of the four Schedules Q, as she states them.
 */

import {
  EIC_KEYS,
  makeRemicResidualInterestFactKey,
  makeW2FactKey,
  type RemicResidualInterestFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CORELE_USER_ID = "corele-integration";
export const CORELE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CORELE_USER_ID,
  taxYear: CORELE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CORELE = {
  firstName: "Corele",
  lastName: "Hadderly",
  ssn: "400-00-3814",
  street: "2209 Pecan Hollow Lane",
  city: "Waco",
  state: "TX",
  zip: "76710",
};

const address = { line1: CORELE.street, city: CORELE.city, state: CORELE.state, zip: CORELE.zip };

// Corele's W-2 from a made-up bookshop: part-time wages, no plan.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Brazos Bend Books LLC",
  employerEin: "00-0003815",
  employerAddress: { line1: "418 Austin Avenue", city: "Waco", state: "TX", zip: "76701" },
  employee: { firstName: CORELE.firstName, lastName: CORELE.lastName, ssn: CORELE.ssn, address },
  box1: 13000,
  box2: 1100,
  box3: 13000,
  box4: 806,
  box5: 13000,
  box6: 188.5,
};

/*
 * A residual interest in a made-up REMIC. The four Schedules Q (Form 1066) add to:
 * line 1b $9,040.37 taxable income, line 2c $8,812.60 excess inclusion, line 3b $296.55.
 */
const remic: RemicResidualInterestFactValue = {
  remicName: "Heartland Residential REMIC Trust 2019-R",
  remicEin: "00-0003816",
  excessInclusion: 8812.6,
  taxableIncomeOrNetLoss: 9040.37,
  line3bIncome: 296.55,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CORELE_USER_ID, taxYear: CORELE_TAX_YEAR, suffix, value });

export const coreleFacts: TaxFactRow[] = [
  idFact("name.first", CORELE.firstName),
  idFact("name.last", CORELE.lastName),
  idFact("ssn", CORELE.ssn),
  idFact("dob", "07/14/1987"),
  idFact("address.street", CORELE.street),
  idFact("address.city", CORELE.city),
  idFact("address.state", CORELE.state),
  idFact("address.zip", CORELE.zip),
  idFact("occupation", "Bookseller"),
  idFact("phone", "254-555-0138"),
  fact("wages", makeW2FactKey("brazos-bend-books"), w2, "W-2 from Brazos Bend Books."),
  // The earned income credit questions: her wages are under the no-child limit, so Cade asks them.
  fact("other", EIC_KEYS.nonresidentAlien, false, "Stated by Corele: a U.S. citizen."),
  fact("other", EIC_KEYS.mainHomeInUs, true, "Stated by Corele: lived in Waco all year."),
  fact("other", EIC_KEYS.claimableAsDependent, false, "Stated by Corele."),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false, "Stated by Corele."),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, "Stated by Corele."),
  fact("other", EIC_KEYS.barredByIrs, false, "Stated by Corele."),
  fact(
    "investment_income",
    makeRemicResidualInterestFactKey("heartland-2019-r"),
    remic,
    "Stated by Corele from the four 2025 Schedules Q (Form 1066) of Heartland Residential REMIC Trust 2019-R.",
  ),
];
