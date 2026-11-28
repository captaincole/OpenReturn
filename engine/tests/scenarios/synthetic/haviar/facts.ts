/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Haviar Quellan runs a fruit drying and salsa packing business in Merced:
 * growers pay her to dry and pack their fruit, and they leave her their
 * surplus lots, which she processes and gives to a food bank. She keeps each
 * certificate. No input documents: the facts are her business's books, the
 * certificates, her Idaho return, her 2024 return and her answers.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_FRESH_FRUIT_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaFreshFruitDonationFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeOtherStateTaxFactKey,
  type BusinessFactValue,
  type CaFreshFruitDonationFactValue,
  type OtherStateTaxFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HAVIAR_USER_ID = "haviar-synthetic";
export const HAVIAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Haviar, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HAVIAR_USER_ID,
  taxYear: HAVIAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "2875 Yosemite Parkway", city: "Merced", state: "CA", zip: "95340" };

/*
 * Her processing business (Schedule C). She charges growers by the pound, so
 * she sells no goods of her own. The labor and supplies that went into the
 * donated lots are in these expenses.
 */
const processing: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Fruit drying and salsa packing",
  code: "311400",
  name: "Quellan Valley Processing",
  address: { street: "1460 West Childs Avenue", city: "Merced", state: "CA", zip: "95341" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 240000,
  expenses: {
    wages: 68000,
    supplies: 21000,
    utilities: 14000,
    rentOtherProperty: 24000,
    insurance: 5000,
    taxesAndLicenses: 3000,
  },
  specifiedService: false,
  w2WagesPaid: 68000,
  qualifiedPropertyUbia: 0,
};

/*
 * Part I: three donations. She sells no dried fruit or salsa of her own, so
 * no wholesale sales of hers price them: the dried apricots take the USDA
 * regional price, and the salsa and the raisins the value on the
 * certificate (ca-3814-inst-2025::sec::c-qualifications::b01, ::b02).
 */
const DONATIONS: Array<[string, CaFreshFruitDonationFactValue]> = [
  [
    "apricots-march",
    {
      date: "2025-03-20",
      productType: "Dried apricots",
      quantity: 2400,
      unit: "lbs",
      county: "Stanislaus",
      valuation: { method: "usda_market_price", marketPricePerUnit: 4.85 },
    },
  ],
  [
    "salsa-august",
    {
      date: "2025-08-05",
      productType: "Salsa (16 oz jars)",
      quantity: 600,
      unit: "cases",
      county: "Merced",
      valuation: { method: "certificate", qualifiedValue: 10800 },
    },
  ],
  [
    "raisins-october",
    {
      date: "2025-10-09",
      productType: "Raisins",
      quantity: 3000,
      unit: "lbs",
      county: "Madera",
      valuation: { method: "certificate", qualifiedValue: 6150 },
    },
  ],
];

/*
 * Idaho nonresident return (Form 43): $30,000 of her profit is from the
 * drying line she runs at a grower's plant near Twin Falls in the fall, a
 * business carried on in Idaho.
 */
const idaho: OtherStateTaxFactValue = {
  state: "ID",
  items: [
    {
      description: "Business income, Twin Falls drying line",
      californiaAmount: 30000,
      otherStateAmount: 30000,
    },
  ],
  taxPaid: 1450,
  otherStateAdjustedGrossIncome: 30000,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 6000 }],
  ["2025-q2", { date: "2025-06-16", amount: 6000 }],
  ["2025-q3", { date: "2025-09-15", amount: 6000 }],
  ["2025-q4", { date: "2026-01-15", amount: 6000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HAVIAR_USER_ID, taxYear: HAVIAR_TAX_YEAR, suffix, value });

export const haviarFacts: TaxFactRow[] = [
  idFact("name.first", "Haviar"),
  idFact("name.last", "Quellan"),
  idFact("ssn", "400-00-3815"),
  idFact("dob", "11/27/1980"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Merced"),
  idFact("occupation", "Food processor"),
  idFact("phone", "209-555-0164"),
  fact(
    "self_employment",
    makeBusinessFactKey("quellan-valley-processing"),
    processing,
    `${VERBAL}: her books for Quellan Valley Processing.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: she owns the business; no one classifies her as an employee.`,
  ),
  ...DONATIONS.map(([slug, value]) =>
    fact(
      "self_employment",
      makeCaFreshFruitDonationFactKey(slug),
      value,
      `${VERBAL}: the food bank's certificate.`,
    ),
  ),
  fact(
    "self_employment",
    CA_FRESH_FRUIT_KEYS.deduction,
    { deductedOn: "schedule_c" },
    `${VERBAL}: the labor and supplies are on Schedule C.`,
  ),
  fact("other", CA_FRESH_FRUIT_KEYS.carryover, 0, `${VERBAL}: no FTB 3814 in 2024.`),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("id"),
    idaho,
    `${VERBAL}: from her 2025 Idaho Form 43.`,
  ),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 20000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 98000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    6000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
