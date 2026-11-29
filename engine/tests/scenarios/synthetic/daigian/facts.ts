/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Daigian Varrow is a lab manager in Davis. She once owned a solar
 * installation on a rental building and a drug testing firm; two repealed
 * California credits from them still carry over. No document prints the FTB
 * 3540 amounts: they come from her 2024 FTB 3540.
 */

import {
  makeCaRepealedCreditCarryoverFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DAIGIAN_USER_ID = "daigian-synthetic";
export const DAIGIAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Daigian, 2026-11-28";
const PRIOR_RETURN = "Her filed 2024 FTB 3540 Part I, column (g)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DAIGIAN_USER_ID,
  taxYear: DAIGIAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { line1: "2219 Arboretum Terrace", city: "Davis", state: "CA", zip: "95616" };
const TAXPAYER = { firstName: "Daigian", lastName: "Varrow", ssn: "400-00-3541" };

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Putah Creek Analytical Labs LLC",
  employerEin: "12-3453541",
  employerAddress: { line1: "610 Second Street", city: "Davis", state: "CA", zip: "95616" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 96000,
  box2: 11500,
  box3: 96000,
  box4: 5952,
  box5: 96000,
  box6: 1392,
  box14: [{ label: "CA SDI", amount: 1152 }],
  box15: "CA",
  box16: 96000,
  box17: 4200,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DAIGIAN_USER_ID, taxYear: DAIGIAN_TAX_YEAR, suffix, value });

export const daigianFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "12/02/1961"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Yolo"),
  idFact("occupation", "Laboratory manager"),
  idFact("phone", "530-555-0163"),
  fact("wages", makeW2FactKey("putah-creek"), w2, "W-2 from Putah Creek Analytical Labs LLC."),
  fact(
    "state_local_tax",
    makeCaRepealedCreditCarryoverFactKey("196"),
    2600,
    `${PRIOR_RETURN}, code 196: the commercial solar electric system on her former rental building, 1993.`,
  ),
  fact(
    "state_local_tax",
    makeCaRepealedCreditCarryoverFactKey("185"),
    4100,
    `${PRIOR_RETURN}, code 185: clinical testing by her former firm, 1991 (not a passive activity).`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: employer plan.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
