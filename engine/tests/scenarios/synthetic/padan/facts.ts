/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Padan Vellacourt runs a fresh produce distribution business in Fresno. She
 * hauls growers' surplus produce to two food banks and keeps each food bank's
 * certificate. No input documents: the facts are her business's books and
 * trip log, the K-1 statement as she reads it, her 2024 return and her
 * answers. The K-1 partnership's income is left out: the engine has no
 * California K-1, so this scenario tests the credit alone.
 */

import {
  CA_AG_TRANSPORT_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaAgTransportPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaAgTransportCostsFactValue,
  type CaAgTransportPassThroughFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const PADAN_USER_ID = "padan-synthetic";
export const PADAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Padan, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: PADAN_USER_ID,
  taxYear: PADAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "5318 North Teilman Avenue", city: "Fresno", state: "CA", zip: "93711" };

/*
 * Her produce distribution business (Schedule C). She distributes growers'
 * produce on commission, so she sells no goods of her own. Line 9 car and
 * truck expenses include the $14,800 of trips to the food banks.
 */
const distribution: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Fresh produce distribution",
  code: "424480",
  name: "Vellacourt Produce Distributors",
  address: { street: "2210 East Olive Avenue", city: "Fresno", state: "CA", zip: "93701" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 260000,
  expenses: {
    carAndTruck: 31000,
    wages: 52000,
    rentOtherProperty: 18000,
    supplies: 6000,
    utilities: 5000,
    insurance: 7000,
    taxesAndLicenses: 4000,
  },
  specifiedService: false,
  w2WagesPaid: 52000,
  qualifiedPropertyUbia: 0,
};

/*
 * Line 1: the actual costs of the food bank trips (fuel, a hired driver's
 * meals on the overnight runs, tolls), from her trip log. No depreciation or
 * insurance (ca-3547-form-2025::sec::d-definitions::b01). She deducted them on
 * Schedule C line 9.
 */
const costs: CaAgTransportCostsFactValue = {
  method: "actual",
  actualCosts: 14800,
  deductedOn: "schedule_c",
  hasDoneeCertificate: true,
};

/* Line 3: a packing partnership she owns part of also hauled donated produce and passed its credit through. */
const passThrough: CaAgTransportPassThroughFactValue = {
  entityName: "Kings River Packing LP",
  entityId: "202110738214",
  credit: 1150.4,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 7000 }],
  ["2025-q2", { date: "2025-06-16", amount: 7000 }],
  ["2025-q3", { date: "2025-09-15", amount: 7000 }],
  ["2025-q4", { date: "2026-01-15", amount: 7000 }],
];

const K1 = "Schedule K-1 (565) from Kings River Packing LP and its statement";

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: PADAN_USER_ID, taxYear: PADAN_TAX_YEAR, suffix, value });

export const padanFacts: TaxFactRow[] = [
  idFact("name.first", "Padan"),
  idFact("name.last", "Vellacourt"),
  idFact("ssn", "400-00-3547"),
  idFact("dob", "08/22/1976"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Produce distributor"),
  idFact("phone", "559-555-0147"),
  fact(
    "self_employment",
    makeBusinessFactKey("vellacourt-produce"),
    distribution,
    `${VERBAL}: her books for Vellacourt Produce Distributors.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: she owns the business; no one classifies her as an employee.`,
  ),
  fact(
    "self_employment",
    CA_AG_TRANSPORT_KEYS.costs,
    costs,
    `${VERBAL}: her trip log for the food bank runs and the two food banks' certificates.`,
  ),
  fact(
    "state_local_tax",
    makeCaAgTransportPassThroughFactKey("kings-river-packing"),
    passThrough,
    `${K1}.`,
  ),
  fact("other", CA_AG_TRANSPORT_KEYS.carryover, 2300, "Her filed 2024 FTB 3547, line 8."),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 24000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 128000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    5000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
