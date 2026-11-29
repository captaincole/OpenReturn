/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Jarid Vellacourt runs a metal fabrication shop with one site in Calexico
 * (a former Manufacturing Enhancement Area) and one in El Centro. His 2024
 * FTB 3808 carried an MEA hiring credit to 2025. No input documents: the
 * facts are his shop's books, his property and payroll records for Worksheet
 * I, his 2024 return and his answers.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_MEA_CATEGORY,
  CA_MEA_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeOtherStateTaxFactKey,
  type BusinessFactValue,
  type CaMeaBusinessFactValue,
  type CaMeaIncomeRow,
  type OtherStateTaxFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JARID_USER_ID = "jarid-synthetic";
export const JARID_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Jarid, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JARID_USER_ID,
  taxYear: JARID_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "418 Rockwood Avenue", city: "Calexico", state: "CA", zip: "92231" };

/*
 * His fabrication shop (Schedule C): $150,000 of net profit, $15,000 of it
 * from jobs in New Mexico. Its $1,200,000 of receipts are not under
 * $1,000,000, so he is not a qualified taxpayer for the AMTI exclusion
 * (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01)
 * and Schedule P (540) line 17 is blank.
 */
const shop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Structural steel fabrication",
  code: "332300",
  name: "Vellacourt Steel Works",
  address: { street: "1290 Industrial Way", city: "Calexico", state: "CA", zip: "92231" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 1200000,
  expenses: {
    wages: 180000,
    rentOtherProperty: 48000,
    supplies: 764000,
    utilities: 22000,
    insurance: 15000,
    taxesAndLicenses: 9000,
    repairs: 12000,
  },
  specifiedService: false,
  w2WagesPaid: 180000,
  qualifiedPropertyUbia: 0,
};

/*
 * The SIC code, items B to H and Worksheet I, Section A: seven tenths of the
 * shop's property and four fifths of its payroll are at the Calexico site.
 */
const meaBusiness: CaMeaBusinessFactValue = {
  sicCode: "3441",
  businessName: "Vellacourt Steel Works",
  businessAddress: "1290 Industrial Way, Calexico, CA 92231",
  meaName: "Calexico",
  operatesBusiness: true,
  principalBusinessActivityCode: "332300",
  employees: 5,
  grossReceipts: 1200000,
  totalAssets: 385000,
  property: { california: 500000, mea: 350000 },
  payroll: { california: 180000, mea: 144000 },
};

/*
 * Worksheet I, Section B line 6: the shop's California source business income
 * (Schedule R): the $150,000 profit less the $15,000 New Mexico jobs.
 */
const meaIncome: CaMeaIncomeRow[] = [
  { line: "schedule_c", description: "Vellacourt Steel Works", amount: 135000 },
];

/* The New Mexico jobs: New Mexico taxed $15,000 of the shop's profit. */
const newMexico: OtherStateTaxFactValue = {
  state: "NM",
  items: [
    {
      description: "Schedule C profit, New Mexico fabrication jobs",
      californiaAmount: 15000,
      otherStateAmount: 15000,
    },
  ],
  taxPaid: 640,
  otherStateAdjustedGrossIncome: 15000,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 9500 }],
  ["2025-q2", { date: "2025-06-16", amount: 9500 }],
  ["2025-q3", { date: "2025-09-15", amount: 9500 }],
  ["2025-q4", { date: "2026-01-15", amount: 9500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JARID_USER_ID, taxYear: JARID_TAX_YEAR, suffix, value });

export const jaridFacts: TaxFactRow[] = [
  idFact("name.first", "Jarid"),
  idFact("name.last", "Vellacourt"),
  idFact("ssn", "400-00-3808"),
  idFact("dob", "03/14/1969"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Imperial"),
  idFact("occupation", "Steel fabricator"),
  idFact("phone", "760-555-0142"),
  fact(
    "self_employment",
    makeBusinessFactKey("vellacourt-steel"),
    shop,
    `${VERBAL}: his books for Vellacourt Steel Works.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: he owns the shop; no one classifies him as an employee.`,
  ),
  fact(
    CA_MEA_CATEGORY,
    CA_MEA_KEYS.business,
    meaBusiness,
    `${VERBAL}: his fixed asset ledger and payroll register by site (Worksheet I, Section A).`,
  ),
  fact(
    CA_MEA_CATEGORY,
    CA_MEA_KEYS.businessIncome,
    meaIncome,
    `${VERBAL}: his books, the New Mexico jobs taken out (Worksheet I, Section B).`,
  ),
  fact(
    CA_MEA_CATEGORY,
    CA_MEA_KEYS.hiringCreditCarryover,
    12000,
    "His filed 2024 FTB 3808, Schedule Z, line 6B, column (g).",
  ),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("nm"),
    newMexico,
    `${VERBAL}: his 2025 New Mexico PIT-1 and PIT-B.`,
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 34000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 135000, `${VERBAL}: 2024 Form 1040.`),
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
