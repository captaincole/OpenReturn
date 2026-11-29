/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Palo Alto with a very large W-2 and prison inmate labor credits from two
 * entities' K-1s and from 2024. The credit is more than the $5,000,000
 * business credit limit lets her use, and she elects on FTB 3870 to have the
 * disallowed part refunded in 2028 to 2032. Every name, number and address
 * is invented. The K-1s are not in the engine: their amounts are her answers,
 * and the K-1 income is left out, so this scenario tests the credit alone.
 */

import {
  CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
  CA_PRISON_INMATE_LABOR_KEYS,
  makeCaPrisonInmateLaborPassThroughFactKey,
  makeW2FactKey,
  type CaPrisonInmateLaborPassThroughFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const YOELI_USER_ID = "yoeli-synthetic";
export const YOELI_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2290 Laurel Glen Court", city: "Palo Alto", state: "CA", zip: "94301" };
const TAXPAYER = { firstName: "Yoeli", lastName: "Marrowdene", ssn: "400-00-3870" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: YOELI_USER_ID,
  taxYear: YOELI_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: YOELI_USER_ID, taxYear: YOELI_TAX_YEAR, suffix, value });

/* One W-2: salary and a large bonus from a Palo Alto employer. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Coldwater Ridge Robotics Inc",
  employerEin: "12-3803870",
  employerAddress: { line1: "455 Page Mill Road", city: "Palo Alto", state: "CA", zip: "94304" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 120000000,
  box2: 44500000,
  box3: 176100,
  box4: 10918.2,
  box5: 120000000,
  box6: 2818200,
  box14: [{ label: "CA SDI", amount: 1440000 }],
  box15: "CA",
  box16: 120000000,
  box17: 14500000,
};

/* Line 3: two entities run joint venture crews with the state and passed their credits through. */
const foundry: CaPrisonInmateLaborPassThroughFactValue = {
  entityName: "Tehachapi Foundry Works, Inc.",
  entityId: "4538701",
  credit: 4200000,
};
const millwork: CaPrisonInmateLaborPassThroughFactValue = {
  entityName: "Susanville Millwork Partners LP",
  entityId: "202238703870",
  credit: 3300000,
};

export const yoeliFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/02/1972"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Santa Clara"),
  idFact("occupation", "Chief executive"),
  idFact("phone", "650-555-0187"),
  fact("wages", makeW2FactKey("coldwater-ridge"), w2, "W-2 from Coldwater Ridge Robotics Inc."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    makeCaPrisonInmateLaborPassThroughFactKey("tehachapi-foundry"),
    foundry,
    "Schedule K-1 (100S) from Tehachapi Foundry Works, Inc., credits line and its statement.",
  ),
  fact(
    "state_local_tax",
    makeCaPrisonInmateLaborPassThroughFactKey("susanville-millwork"),
    millwork,
    "Schedule K-1 (565) from Susanville Millwork Partners LP, credits line and its statement.",
  ),
  fact(
    "self_employment",
    CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages,
    { wages: 0 },
    "Verbal: she pays no wages herself.",
  ),
  fact(
    "other",
    CA_PRISON_INMATE_LABOR_KEYS.carryover,
    500000,
    "Verbal, from her 2024 FTB 3507 line 7 (credit the $5,000,000 limit disallowed in 2024).",
  ),
  fact(
    "other",
    CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
    true,
    "Verbal: she elects to make the disallowed credit refundable (FTB 3870).",
  ),
];
