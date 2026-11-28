/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Alviarin Sedorne is an oil field engineer in Bakersfield who used to own a
 * small oil producer, a farm with farmworker housing and a diesel refinery.
 * The businesses are gone; their repealed California credits still carry
 * over, and two credits she claimed in earlier years are recaptured in 2025.
 * No document prints the FTB 3540 amounts: they come from her 2024 FTB 3540
 * and Schedule P (540), and her records of the housing and the refinery.
 */

import {
  CA_CREDIT_RECAPTURE_KEYS,
  makeCaRepealedCreditCarryoverFactKey,
  makeW2FactKey,
  type CaEnvironmentalCreditRecaptureFactValue,
  type CaFarmworkerHousingRecaptureFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ALVIARIN_USER_ID = "alviarin-synthetic";
export const ALVIARIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Alviarin, 2026-11-28";
const PRIOR_RETURN = "Her filed 2024 FTB 3540 Part I, column (g)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ALVIARIN_USER_ID,
  taxYear: ALVIARIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { line1: "4127 Panorama Bluff Drive", city: "Bakersfield", state: "CA", zip: "93306" };
const TAXPAYER = { firstName: "Alviarin", lastName: "Sedorne", ssn: "400-00-3540" };

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Kern Basin Petroleum Services Inc",
  employerEin: "12-3453540",
  employerAddress: { line1: "1800 Truxtun Avenue", city: "Bakersfield", state: "CA", zip: "93301" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 410000,
  box2: 92000,
  box3: 176100,
  box4: 10918.2,
  box5: 410000,
  box6: 5945,
  box14: [{ label: "CA SDI", amount: 4920 }],
  box15: "CA",
  box16: 410000,
  box17: 33000,
};

/*
 * Part I: the carryovers her 2024 return carried to 2025, by code
 * (ca-3540-inst-2025::sec::column-a::b01). Two offset tax in Schedule P (540)
 * Section B2 (196, 185); the other three in Section A2.
 */
const CARRYOVERS: Array<[string, number, string]> = [
  ["240", 3200, "the Main Street Small Business Tax Credit of her former shop, 2020"],
  ["203", 4500, "enhanced oil recovery projects of her former oil company, 2021"],
  ["189", 6000, "the employer childcare program of her former farm, 2009"],
  ["196", 15000, "the commercial solar electric system on her former farm, 1992"],
  [
    "185",
    12000,
    "clinical testing by her former drug research firm, 1990 (not a passive activity)",
  ],
];

/* Line 2a: the farm's housing closed after 252 of its 360 months. */
const farmworkerHousing: CaFarmworkerHousingRecaptureFactValue = {
  totalCreditClaimed: 45000,
  monthsOperated: 252,
};

/* Line 2b: the refinery was sold with two years of the five-year term left. */
const environmental: CaEnvironmentalCreditRecaptureFactValue = {
  totalCreditClaimed: 20000,
  yearsRemaining: 2,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ALVIARIN_USER_ID, taxYear: ALVIARIN_TAX_YEAR, suffix, value });

export const alviarinFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/09/1968"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Kern"),
  idFact("occupation", "Petroleum engineer"),
  idFact("phone", "661-555-0154"),
  fact("wages", makeW2FactKey("kern-basin"), w2, "W-2 from Kern Basin Petroleum Services Inc."),
  ...CARRYOVERS.map(([code, amount, what]) =>
    fact(
      "state_local_tax",
      makeCaRepealedCreditCarryoverFactKey(code),
      amount,
      `${PRIOR_RETURN}, code ${code}: ${what}.`,
    ),
  ),
  fact(
    "state_local_tax",
    CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing,
    farmworkerHousing,
    `${VERBAL}: the credit allocation letters and the housing's operating records.`,
  ),
  fact(
    "state_local_tax",
    CA_CREDIT_RECAPTURE_KEYS.environmental,
    environmental,
    `${VERBAL}: her FTB credit worksheets and the refinery's sale agreement.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: employer plan.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
