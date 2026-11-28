/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Graendal Sorvane grows stone fruit, vegetables and almonds near Sanger. She
 * gives surplus produce to a food bank and keeps each certificate. No input
 * documents: the facts are the farm's books and sales records, the
 * certificates, the K-1 statement as she reads it, her 2024 return and her
 * answers. The K-1 partnership's income is left out: the engine has no
 * California K-1, so this scenario tests the credit alone (as padan does).
 */

import {
  CA_FRESH_FRUIT_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeCaFreshFruitDonationFactKey,
  makeCaFreshFruitPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeFarmFactKey,
  type CaFreshFruitDeductionFactValue,
  type CaFreshFruitDonationFactValue,
  type CaFreshFruitPassThroughFactValue,
  type FarmFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GRAENDAL_USER_ID = "graendal-synthetic";
export const GRAENDAL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Graendal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GRAENDAL_USER_ID,
  taxYear: GRAENDAL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "9140 East Jensen Avenue", city: "Sanger", state: "CA", zip: "93657" };

/*
 * Her farm, cash method, material participation, a profit. No depreciation:
 * the equipment is fully depreciated. The costs of growing the donated
 * produce are in these expenses, so the credit reduces them for California.
 */
const farm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Stone fruit and vegetables",
  code: "111336",
  ein: "00-0003814",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  productSales: 270000,
  agriculturalProgramPayments: 0,
  customHireIncome: 0,
  expenses: {
    chemicals: 14000,
    fertilizersAndLime: 16000,
    gasolineFuelAndOil: 12000,
    insurance: 6000,
    laborHired: 72000,
    repairs: 9000,
    supplies: 8000,
    taxes: 4000,
    utilities: 9000,
  },
  newDepreciableProperty: false,
  w2WagesPaid: 72000,
  qualifiedPropertyUbia: 0,
};

/*
 * Part I: five donations to the food bank, from its certificates. The value
 * of each comes from the month's like grade wholesale sales when she sold the
 * item that month, else from the USDA regional price; the almonds' value is
 * the one the certificate prints (ca-3814-inst-2025::sec::c-qualifications::b01).
 */
const DONATIONS: Array<[string, CaFreshFruitDonationFactValue]> = [
  [
    "peaches-june",
    {
      date: "2025-06-12",
      productType: "Yellow peaches",
      quantity: 8000,
      unit: "lbs",
      county: "Fresno",
      valuation: {
        method: "own_wholesale_sales",
        wholesaleSalesDollars: 41600,
        wholesaleSalesUnits: 52000,
      },
    },
  ],
  [
    "nectarines-july",
    {
      date: "2025-07-18",
      productType: "Nectarines",
      quantity: 6500,
      unit: "lbs",
      county: "Fresno",
      valuation: {
        method: "own_wholesale_sales",
        wholesaleSalesDollars: 27300,
        wholesaleSalesUnits: 35000,
      },
    },
  ],
  [
    "tomatoes-august",
    {
      date: "2025-08-22",
      productType: "Fresh tomatoes",
      quantity: 12000,
      unit: "lbs",
      county: "Tulare",
      valuation: { method: "usda_market_price", marketPricePerUnit: 0.46 },
    },
  ],
  [
    "peppers-september",
    {
      date: "2025-09-30",
      productType: "Bell peppers",
      quantity: 4250,
      unit: "lbs",
      county: "Fresno",
      valuation: { method: "usda_market_price", marketPricePerUnit: 0.615 },
    },
  ],
  [
    "almonds-november",
    {
      date: "2025-11-14",
      productType: "Almonds",
      quantity: 1800,
      unit: "lbs",
      county: "Fresno",
      valuation: { method: "certificate", qualifiedValue: 5382 },
    },
  ],
];

/* The costs of growing the donated produce are farm expenses on Schedule F. */
const deduction: CaFreshFruitDeductionFactValue = { deductedOn: "schedule_f" };

/* Part II line 3: a packing partnership she owns part of donated fruit too and passed its credit through. */
const passThrough: CaFreshFruitPassThroughFactValue = {
  entityName: "Kings Canyon Packers LP",
  entityId: "202310449126",
  credit: 612.35,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 5500 }],
  ["2025-q2", { date: "2025-06-16", amount: 5500 }],
  ["2025-q3", { date: "2025-09-15", amount: 5500 }],
  ["2025-q4", { date: "2026-01-15", amount: 5500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GRAENDAL_USER_ID, taxYear: GRAENDAL_TAX_YEAR, suffix, value });

export const graendalFacts: TaxFactRow[] = [
  idFact("name.first", "Graendal"),
  idFact("name.last", "Sorvane"),
  idFact("ssn", "400-00-3814"),
  idFact("dob", "05/03/1972"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Fruit and vegetable grower"),
  idFact("phone", "559-555-0138"),
  fact(
    "self_employment",
    makeFarmFactKey("jensen-avenue-farm"),
    farm,
    `${VERBAL}: the farm's books.`,
  ),
  ...DONATIONS.map(([slug, value]) =>
    fact(
      "self_employment",
      makeCaFreshFruitDonationFactKey(slug),
      value,
      `${VERBAL}: the food bank's certificate and her sales records for the month.`,
    ),
  ),
  fact(
    "self_employment",
    CA_FRESH_FRUIT_KEYS.deduction,
    deduction,
    `${VERBAL}: the growing costs are on Schedule F.`,
  ),
  fact(
    "state_local_tax",
    makeCaFreshFruitPassThroughFactKey("kings-canyon-packers"),
    passThrough,
    "Schedule K-1 (565) from Kings Canyon Packers LP and its statement.",
  ),
  fact("other", CA_FRESH_FRUIT_KEYS.carryover, 1450, "Her filed 2024 FTB 3814, line 7."),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: IRS Direct Pay confirmation.`,
    ),
  ),
  fact(
    "estimated_payments",
    ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied,
    0,
    `${VERBAL}: no 2024 overpayment applied.`,
  ),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 19000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 112000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    4000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
