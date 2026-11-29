/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Sacramento whose only low-income housing credits are a trust's K-1 credit,
 * which is not from a passive activity, and a carryover from 2024. With no
 * passive credit, FTB 3801-CR does not file, and with one credit Form 540
 * line 43 takes it. Every name, number and address is invented. The K-1 is
 * not in the engine: its credit is her answer, and its income is left out.
 */

import {
  CA_LOW_INCOME_HOUSING_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  makeCaLowIncomeHousingPassThroughFactKey,
  makeW2FactKey,
  type CaLowIncomeHousingPassThroughFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TIANA_USER_ID = "tiana-synthetic";
export const TIANA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "5120 Carlson Drive", city: "Sacramento", state: "CA", zip: "95819" };
const TAXPAYER = { firstName: "Tiana", lastName: "Rosswell", ssn: "400-00-3522" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TIANA_USER_ID,
  taxYear: TIANA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TIANA_USER_ID, taxYear: TIANA_TAX_YEAR, suffix, value });

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Capitol Mall Survey Group LLC",
  employerEin: "12-3803522",
  employerAddress: { line1: "1020 10th Street", city: "Sacramento", state: "CA", zip: "95814" },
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
  box17: 9800,
};

/* Her grandfather's trust; she says the trust's credit is not from a passive activity. */
const rosswellTrust: CaLowIncomeHousingPassThroughFactValue = {
  entityType: "estate_or_trust",
  entityName: "Rosswell Family Trust",
  entityId: "94-6303522",
  buildingIdentificationNumber: "CA-21-06618",
  credit: 2500,
  passive: false,
};

export const tianaFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/17/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "916-555-0177"),
  fact("wages", makeW2FactKey("capitol-mall"), w2, "W-2 from Capitol Mall Survey Group LLC."),
  fact("other", CA_MISC_DEDUCTION_KEYS.investmentFees, 0, "Verbal: no investment fees."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    makeCaLowIncomeHousingPassThroughFactKey("rosswell-trust"),
    rosswellTrust,
    "Schedule K-1 (541) from the Rosswell Family Trust, line 13d and its statement.",
  ),
  fact(
    "other",
    CA_LOW_INCOME_HOUSING_KEYS.carryover,
    3000,
    "Verbal, from her 2024 FTB 3521 line 13.",
  ),
];
