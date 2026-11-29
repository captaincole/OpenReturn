/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the controlled foreign corporation's
 * amounts are Branlet's stated answers from its Schedule I-1
 * (facts/kinds/cfcTestedItem.ts).
 */

import {
  makeCfcTestedItemFactKey,
  makeW2FactKey,
  type CfcTestedItemValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BRANLET_USER_ID = "branlet-synthetic";
export const BRANLET_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const HOME = { line1: "8992 Sutter Bend Ct", city: "Sacramento", state: "CA", zip: "95814" };
const TAXPAYER = { firstName: "Branlet", lastName: "Ashcombe", ssn: "400-00-8998" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BRANLET_USER_ID,
  taxYear: BRANLET_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BRANLET_USER_ID, taxYear: BRANLET_TAX_YEAR, suffix, value });

const riverW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Rivergate Analytics Inc",
  employerEin: "00-0089980",
  employerAddress: { line1: "1200 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 120000,
  box2: 18000,
  box3: 120000,
  box4: 7440,
  box5: 120000,
  box6: 1740,
  box14: [{ label: "CA SDI", amount: 1440 }],
  box15: "CA",
  box16: 120000,
  box17: 7200,
};

/* One CFC, wholly owned, with tested income and QBAI. */
const tallow: CfcTestedItemValue = {
  name: "Tallowmere Design Ltd",
  referenceId: "ASH-CFC-01",
  testedIncomeOrLoss: 150000,
  proRataShare: 150000,
  proRataShareOfQbai: 400000,
  proRataShareOfTestedInterestExpense: 6000,
};

export const branletFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "07/17/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Data scientist"),
  idFact("phone", "916-555-0899"),
  fact("wages", makeW2FactKey("rivergate"), riverW2, "W-2 from Rivergate Analytics Inc."),
  fact(
    "foreign",
    makeCfcTestedItemFactKey("tallowmere"),
    tallow,
    "Verbal, 2026-11-29: Schedule I-1 (Form 5471) of Tallowmere Design Ltd for its 2025 year.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
];
