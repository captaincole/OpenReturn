/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Santa Cruz who rehabilitated her historic bungalow, her principal
 * residence, and received a State Historic Rehabilitation Tax Credit
 * allocation from the CTCAC. Every name, number and address is invented.
 * The CTCAC allocation letter is not in the engine: its credit and number are
 * her answers.
 */

import {
  CA_HISTORIC_REHAB_KEYS,
  makeW2FactKey,
  type CaHistoricRehabAllocationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KUMIRA_USER_ID = "kumira-synthetic";
export const KUMIRA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "318 Seabright Lane", city: "Santa Cruz", state: "CA", zip: "95062" };
const TAXPAYER = { firstName: "Kumira", lastName: "Halvorsen", ssn: "400-00-3835" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KUMIRA_USER_ID,
  taxYear: KUMIRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KUMIRA_USER_ID, taxYear: KUMIRA_TAX_YEAR, suffix, value });

/* One W-2 from a Santa Cruz employer. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pacific Kelp Analytics Inc",
  employerEin: "12-3803835",
  employerAddress: { line1: "1400 Delaware Ave", city: "Santa Cruz", state: "CA", zip: "95060" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 150000,
  box2: 24000,
  box3: 150000,
  box4: 9300,
  box5: 150000,
  box6: 2175,
  box14: [{ label: "CA SDI", amount: 1800 }],
  box15: "CA",
  box16: 150000,
  box17: 9000,
};

/*
 * The CTCAC allocation: 20% of $110,000 of qualified rehabilitation
 * expenditures on her principal residence, completed and placed in service
 * in 2025: a $22,000 credit, inside the $5,000 to $25,000 an individual's
 * residence may have.
 */
const allocation: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-25-0418",
  generatedBy: "taxpayer",
  currentYearCredit: 22000,
  qualifiedResidence: true,
  priorResidenceCreditInLastNineYears: false,
};

export const kumiraFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "07/22/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Santa Cruz"),
  idFact("occupation", "Marine data scientist"),
  idFact("phone", "831-555-0183"),
  fact("wages", makeW2FactKey("pacific-kelp"), w2, "W-2 from Pacific Kelp Analytics Inc."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    CA_HISTORIC_REHAB_KEYS.allocation,
    allocation,
    "CTCAC tax credit allocation letter for the rehabilitation of her Seabright Lane home.",
  ),
  fact(
    "other",
    CA_HISTORIC_REHAB_KEYS.carryover,
    0,
    "Verbal: first year of the credit, no carryover.",
  ),
];
