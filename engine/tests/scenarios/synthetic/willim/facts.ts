/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Willim Strade grows vegetables near Salinas. In 2025 two of his farm hands
 * were certified as eligible individuals for the Homeless Hiring Tax Credit,
 * and the FTB reserved a credit for each. Their wages are labor hired on
 * Schedule F. No input documents: the facts are the farm's books, the HHTC
 * certificates, the reservation confirmations and his answers.
 */

import {
  CA_HOMELESS_HIRING_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeEstimatedTaxPaymentFactKey,
  makeFarmFactKey,
  type CaHomelessHiringBusinessFactValue,
  type FarmFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const WILLIM_USER_ID = "willim-synthetic";
export const WILLIM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Willim, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: WILLIM_USER_ID,
  taxYear: WILLIM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "18820 Old Stage Road", city: "Salinas", state: "CA", zip: "93908" };

/* His farm, cash method, material participation, a profit. No depreciation: the equipment is leased. */
const farm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Vegetables",
  code: "111219",
  ein: "00-0003831",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  productSales: 310000,
  agriculturalProgramPayments: 0,
  customHireIncome: 0,
  expenses: {
    chemicals: 12000,
    fertilizersAndLime: 18000,
    gasolineFuelAndOil: 11000,
    insurance: 7000,
    laborHired: 95000,
    repairs: 6000,
    supplies: 9000,
    taxes: 5000,
    utilities: 8000,
  },
  newDepreciableProperty: false,
  w2WagesPaid: 95000,
  qualifiedPropertyUbia: 0,
};

/* FTB 3831 Worksheet 1: two farm hands, their 2025 hours from the payroll register. */
const homelessHiring: CaHomelessHiringBusinessFactValue = {
  owner: "taxpayer",
  wagesDeductedOn: "schedule_f",
  eligibleIndividuals: [
    { name: "Osric Belvane", hoursWorked: 1500, tentativeCreditReservation: true },
    { name: "Tamra Quell", hoursWorked: 520, tentativeCreditReservation: true },
  ],
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 4500 }],
  ["2025-q2", { date: "2025-06-16", amount: 4500 }],
  ["2025-q3", { date: "2025-09-15", amount: 4500 }],
  ["2025-q4", { date: "2026-01-15", amount: 4500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: WILLIM_USER_ID, taxYear: WILLIM_TAX_YEAR, suffix, value });

export const willimFacts: TaxFactRow[] = [
  idFact("name.first", "Willim"),
  idFact("name.last", "Strade"),
  idFact("ssn", "400-00-3832"),
  idFact("dob", "02/09/1969"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Monterey"),
  idFact("occupation", "Vegetable grower"),
  idFact("phone", "831-555-0172"),
  fact("self_employment", makeFarmFactKey("old-stage-farm"), farm, `${VERBAL}: the farm's books.`),
  fact(
    "self_employment",
    CA_HOMELESS_HIRING_KEYS.business,
    homelessHiring,
    `${VERBAL}: his payroll register, the HHTC certificates and the FTB reservation confirmations.`,
  ),
  fact("other", CA_HOMELESS_HIRING_KEYS.carryover, 0, `${VERBAL}: first year with the credit.`),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 17000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 120000, `${VERBAL}: 2024 Form 1040.`),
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
