/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Fresno who owns part of a partnership that gave to the College Access Tax
 * Credit Fund and passed its credit through. The credit is more than his
 * California tax, so the rest carries to 2026. Every name, number and address
 * is invented. The K-1 is not in the engine: the credit is his answer, and the
 * K-1 income is left out, so this scenario tests the credit alone.
 */

import {
  CA_COLLEGE_ACCESS_KEYS,
  makeCaCollegeAccessPassThroughFactKey,
  makeW2FactKey,
  type CaCollegeAccessPassThroughFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ODRIN_USER_ID = "odrin-synthetic";
export const ODRIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2318 East Shepherd Lane", city: "Fresno", state: "CA", zip: "93720" };
const TAXPAYER = { firstName: "Odrin", lastName: "Castellane", ssn: "400-00-3593" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ODRIN_USER_ID,
  taxYear: ODRIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ODRIN_USER_ID, taxYear: ODRIN_TAX_YEAR, suffix, value });

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "San Joaquin Irrigation Supply Inc",
  employerEin: "12-3593592",
  employerAddress: {
    line1: "1500 North Blackstone Ave",
    city: "Fresno",
    state: "CA",
    zip: "93703",
  },
  employee: { ...TAXPAYER, address: HOME },
  box1: 95000,
  box2: 11400,
  box3: 95000,
  box4: 5890,
  box5: 95000,
  box6: 1377.5,
  box14: [{ label: "CA SDI", amount: 1140 }],
  box15: "CA",
  box16: 95000,
  box17: 3900,
};

/* Line 2: the partnership gave to the fund and passed his share of its credit through. */
const passThrough: CaCollegeAccessPassThroughFactValue = {
  entityName: "Kings River Orchards LP",
  entityIdType: "fein",
  entityId: "77-0483592",
  credit: 6400,
};

export const odrinFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "11/02/1986"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Sales manager"),
  idFact("phone", "559-555-0193"),
  fact("wages", makeW2FactKey("san-joaquin"), w2, "W-2 from San Joaquin Irrigation Supply Inc."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    makeCaCollegeAccessPassThroughFactKey("kings-river"),
    passThrough,
    "Schedule K-1 (565) from Kings River Orchards LP, credits line and its statement.",
  ),
  fact("other", CA_COLLEGE_ACCESS_KEYS.carryover, 0, "Verbal: no FTB 3592 in 2024."),
];
