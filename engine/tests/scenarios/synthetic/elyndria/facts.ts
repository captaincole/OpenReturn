/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Elyndria Marrow is a Sacramento controls engineer. She owns part of a
 * partnership that holds a California Competes Tax Credit agreement and
 * passes its credit through; she worked some weeks in Colorado and owns part
 * of an LLC that paid the PTE elective tax. No input documents: the K-1s and
 * the Colorado return are not in the engine, so their amounts are her
 * answers, and the K-1 income is left out: this scenario tests the credits.
 */

import {
  CA_COMPETES_KEYS,
  CA_PTE_CREDIT_CARRYOVER_KEY,
  makeCaCompetesPassThroughFactKey,
  makeCaPteElectiveCreditFactKey,
  makeOtherStateTaxFactKey,
  makeW2FactKey,
  type CaCompetesPassThroughFactValue,
  type CaPteElectiveCreditFactValue,
  type OtherStateTaxFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ELYNDRIA_USER_ID = "elyndria-synthetic";
export const ELYNDRIA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Elyndria, 2026-11-28";
const HOME = { line1: "2716 Portola Way", city: "Sacramento", state: "CA", zip: "95818" };
const TAXPAYER = { firstName: "Elyndria", lastName: "Marrow", ssn: "400-00-3532" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ELYNDRIA_USER_ID,
  taxYear: ELYNDRIA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ELYNDRIA_USER_ID, taxYear: ELYNDRIA_TAX_YEAR, suffix, value });

/* One W-2 from a Sacramento employer; her weeks on a Denver job are part of box 1. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Capitol Grid Controls Inc",
  employerEin: "12-3803531",
  employerAddress: { line1: "1500 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 215000,
  box2: 38000,
  box3: 176100,
  box4: 10918.2,
  box5: 215000,
  box6: 3117.5,
  box14: [{ label: "CA SDI", amount: 2580 }],
  box15: "CA",
  box16: 215000,
  box17: 15200,
};

/* Her Colorado nonresident return for the weeks worked in Denver. */
const colorado: OtherStateTaxFactValue = {
  state: "CO",
  items: [
    {
      description: "Wages, Denver substation job",
      californiaAmount: 20000,
      otherStateAmount: 20000,
    },
  ],
  taxPaid: 880,
  otherStateAdjustedGrossIncome: 20000,
};

/* Line 4a: the partnership met its 2025 milestones and passed her share of the credit through. */
const competes: CaCompetesPassThroughFactValue = {
  entityName: "Delta Breeze Robotics LP",
  entityIdType: "fein",
  entityId: "843531907",
  agreementNumber: "240918-0001",
  yearEarned: 2025,
  credit: 5000,
};

const pteCredit: CaPteElectiveCreditFactValue = {
  entityName: "Sutter Basin Storage LLC",
  entityId: "202010513531",
  credit: 2000,
};

export const elyndriaFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "11/04/1983"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Controls engineer"),
  idFact("phone", "916-555-0177"),
  fact("wages", makeW2FactKey("capitol-grid"), w2, "W-2 from Capitol Grid Controls Inc."),
  fact(
    "state_local_tax",
    makeCaCompetesPassThroughFactKey("delta-breeze"),
    competes,
    "Schedule K-1 (565) from Delta Breeze Robotics LP, credits line and its statement.",
  ),
  fact("other", CA_COMPETES_KEYS.carryovers, [], `${VERBAL}: no FTB 3531 in 2024.`),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("co"),
    colorado,
    "Verbal, from her 2025 Colorado DR 0104 and DR 0104PN.",
  ),
  fact(
    "state_local_tax",
    makeCaPteElectiveCreditFactKey("sutter-basin"),
    pteCredit,
    "Schedule K-1 (568) from Sutter Basin Storage LLC, other credits line and its statement.",
  ),
  fact("other", CA_PTE_CREDIT_CARRYOVER_KEY, 0, "Verbal: no FTB 3804-CR carryover from 2024."),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: employer plan.`),
  fact("other", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
