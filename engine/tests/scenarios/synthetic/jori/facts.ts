/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Jori Tessaly grows citrus near Visalia and sells the fruit to packing
 * houses. She trucks her own unsold fruit to a food bank and keeps its
 * certificate. No input documents: the facts are the orchard's books, her
 * mileage log, her 2024 return and her answers.
 */

import {
  CA_AG_TRANSPORT_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeEstimatedTaxPaymentFactKey,
  makeFarmFactKey,
  makeOtherStateTaxFactKey,
  type CaAgTransportCostsFactValue,
  type FarmFactValue,
  type OtherStateTaxFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JORI_USER_ID = "jori-synthetic";
export const JORI_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Jori, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JORI_USER_ID,
  taxYear: JORI_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "18420 Avenue 280", city: "Visalia", state: "CA", zip: "93292" };

/*
 * Her citrus orchard, cash method, material participation, a profit. No
 * depreciation: the trucks and the trees are fully depreciated. Line 19,
 * gasoline, fuel and oil, includes the fuel for the food bank runs.
 */
const orchard: FarmFactValue = {
  owner: "taxpayer",
  activity: "Citrus",
  code: "111310",
  ein: "00-0003547",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  productSales: 240000,
  agriculturalProgramPayments: 0,
  customHireIncome: 0,
  expenses: {
    chemicals: 12000,
    fertilizersAndLime: 14000,
    gasolineFuelAndOil: 18000,
    insurance: 5000,
    laborHired: 45000,
    repairs: 8000,
    supplies: 4000,
    taxes: 3000,
    utilities: 6000,
  },
  newDepreciableProperty: false,
  w2WagesPaid: 45000,
  qualifiedPropertyUbia: 0,
};

/*
 * Line 1 by the mileage method: 9,250 miles on the food bank runs, from her
 * mileage log (ca-3547-form-2025::sec::line-1::b01). The fuel is deducted on
 * Schedule F.
 */
const costs: CaAgTransportCostsFactValue = {
  method: "mileage",
  miles: 9250,
  deductedOn: "schedule_f",
  hasDoneeCertificate: true,
};

/*
 * Utah nonresident return (TC-40 with TC-40B): $20,000 of her farm profit is
 * from the winter fruit stand she runs in St. George, a business carried on in
 * Utah. Schedule S line 2 is Form 540 line 35 less the FTB 3547 credit
 * (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01).
 */
const utah: OtherStateTaxFactValue = {
  state: "UT",
  items: [
    {
      description: "Farm income, St. George fruit stand",
      californiaAmount: 20000,
      otherStateAmount: 20000,
    },
  ],
  taxPaid: 860,
  otherStateAdjustedGrossIncome: 20000,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 6500 }],
  ["2025-q2", { date: "2025-06-16", amount: 6500 }],
  ["2025-q3", { date: "2025-09-15", amount: 6500 }],
  ["2025-q4", { date: "2026-01-15", amount: 6500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JORI_USER_ID, taxYear: JORI_TAX_YEAR, suffix, value });

export const joriFacts: TaxFactRow[] = [
  idFact("name.first", "Jori"),
  idFact("name.last", "Tessaly"),
  idFact("ssn", "400-00-0547"),
  idFact("dob", "02/09/1969"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Tulare"),
  idFact("occupation", "Citrus grower"),
  idFact("phone", "559-555-0182"),
  fact(
    "self_employment",
    makeFarmFactKey("avenue-280-citrus"),
    orchard,
    `${VERBAL}: the orchard's books.`,
  ),
  fact(
    "self_employment",
    CA_AG_TRANSPORT_KEYS.costs,
    costs,
    `${VERBAL}: her mileage log for the food bank runs and the food bank's certificate.`,
  ),
  fact("other", CA_AG_TRANSPORT_KEYS.carryover, 0, `${VERBAL}: no FTB 3547 in 2024.`),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("ut"),
    utah,
    `${VERBAL}: from her 2025 Utah TC-40 and TC-40B.`,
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 25000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 118000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    8000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
