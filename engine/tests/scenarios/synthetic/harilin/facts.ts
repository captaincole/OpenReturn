/*
 * A made-up taxpayer (README.md): every name and amount is invented. The farm
 * amounts are what he states from the farm's books; the totals include his
 * Forms 1099-PATR, as the Schedule F instructions say. The allocation of the
 * farm's QBI and W-2 wages to the cooperative's qualified payments is his own
 * reasonable method (26 CFR 1.199A-7(f)(2)): no form reports it.
 */

import {
  makeEstimatedTaxPaymentFactKey,
  makeFarmFactKey,
  makeW2FactKey,
  type DatedAmountFactValue,
  type FarmFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HARILIN_USER_ID = "harilin-synthetic";
export const HARILIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HARILIN_USER_ID,
  taxYear: HARILIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const HARILIN = {
  firstName: "Harilin",
  lastName: "Dovarre",
  ssn: "400-00-8996",
  street: "47210 County Road 12",
  city: "Brookings",
  state: "SD",
  zip: "57006",
};

export const FARM_ID = "dovarre-grain";
export const FARM_KEY = makeFarmFactKey(FARM_ID);

/*
 * His corn and soybean farm (cash method, material participation). He sells
 * part of the crop to an independent elevator (line 2) and markets the rest
 * through a grain marketing cooperative, a specified agricultural cooperative:
 * its Forms 1099-PATR show $64,000 of patronage dividends and per-unit retain
 * allocations paid in money (line 3a, all taxable), of which $58,000 are box 7
 * qualified payments. He allocates his expenses by bushels delivered: $46,500
 * of them, $15,000 of wages among them, go with the qualified payments, so the
 * QBI allocable to them is $11,500.
 */
export const grainFarm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Corn and soybeans",
  code: "111150",
  ein: "00-0089960",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  productSales: 236_000,
  cooperativeDistributions: 64_000,
  cooperativeDistributionsNotTaxable: 0,
  cooperativeQualifiedPayments: 58_000,
  // The Form 1099-PATR attachment reports all of line 3b as qualified items of income, none from an SSTB.
  cooperativeQualifiedItems: 64_000,
  cooperativeSstbQualifiedItems: 0,
  // Box 6: the cooperative passes $2,500 of its section 199A(g) deduction through to him.
  cooperativeSection199AgDeduction: 2_500,
  qbiAllocableToQualifiedPayments: 11_500,
  w2WagesAllocableToQualifiedPayments: 15_000,
  expenses: {
    chemicals: 21_400,
    depreciation: 26_800,
    fertilizersAndLime: 38_600,
    gasolineFuelAndOil: 14_200,
    insurance: 9_300,
    laborHired: 62_000,
    rentOther: 31_000,
    repairs: 8_700,
    seedsAndPlants: 29_500,
    taxes: 4_100,
    utilities: 2_900,
  },
  newDepreciableProperty: false,
  w2WagesPaid: 62_000,
  qualifiedPropertyUbia: 540_000,
};

const address = {
  line1: HARILIN.street,
  city: HARILIN.city,
  state: HARILIN.state,
  zip: HARILIN.zip,
};

// His winter job at a seed company (made up): a W-2 as the form would print it.
const seedW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Prairie Seed Genetics Inc",
  employerEin: "00-0089961",
  employerAddress: { line1: "1200 22nd Avenue S", city: "Brookings", state: "SD", zip: "57006" },
  employee: {
    firstName: HARILIN.firstName,
    lastName: HARILIN.lastName,
    ssn: HARILIN.ssn,
    address,
  },
  box1: 58_000,
  box2: 5_900,
  box3: 58_000,
  box4: 3_596,
  box5: 58_000,
  box6: 841,
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 3_500 }],
  ["2025-06", { date: "2025-06-16", amount: 3_500 }],
  ["2025-09", { date: "2025-09-15", amount: 3_500 }],
  ["2026-01", { date: "2026-01-15", amount: 3_500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HARILIN_USER_ID, taxYear: HARILIN_TAX_YEAR, suffix, value });

export const harilinFacts: TaxFactRow[] = [
  idFact("name.first", HARILIN.firstName),
  idFact("name.last", HARILIN.lastName),
  idFact("ssn", HARILIN.ssn),
  idFact("dob", "08/30/1983"),
  idFact("address.street", HARILIN.street),
  idFact("address.city", HARILIN.city),
  idFact("address.state", HARILIN.state),
  idFact("address.zip", HARILIN.zip),
  idFact("occupation", "Farmer"),
  idFact("phone", "605-555-0137"),
  fact("wages", makeW2FactKey("prairie-seed"), seedW2, "W-2 from Prairie Seed Genetics Inc."),
  fact(
    "self_employment",
    FARM_KEY,
    grainFarm,
    `${VERBAL}: the farm's books, with his Forms 1099-PATR and the bushel records behind the allocation.`,
  ),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
