/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Vanin Talmour runs a bakery in Oakland. In 2025 he employed seven people
 * certified as eligible individuals for the Homeless Hiring Tax Credit and
 * received a tentative credit reservation for six of them. No input
 * documents: the facts are his payroll records, the HHTC certificates and
 * reservation confirmations, the K-1 statement as he reads it, his 2024
 * return and his answers. The K-1 partnership's income is left out: the
 * engine has no California K-1, so this scenario tests the credit alone (as
 * bodewhin does).
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaHomelessHiringPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaHomelessHiringBusinessFactValue,
  type CaHomelessHiringPassThroughFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const VANIN_USER_ID = "vanin-synthetic";
export const VANIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Vanin, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: VANIN_USER_ID,
  taxYear: VANIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "2218 Fruitvale Terrace", city: "Oakland", state: "CA", zip: "94601" };

/* His bakery (Schedule C). The wages include those of the eligible individuals. */
const bakery: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Retail bakery",
  code: "311811",
  name: "Talmour Hearth Bakery",
  address: { street: "3407 International Boulevard", city: "Oakland", state: "CA", zip: "94601" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 1300000,
  expenses: {
    wages: 620000,
    rentOtherProperty: 96000,
    supplies: 280000,
    utilities: 40000,
    insurance: 30000,
    taxesAndLicenses: 60000,
  },
  specifiedService: false,
  w2WagesPaid: 620000,
  qualifiedPropertyUbia: 0,
};

/*
 * FTB 3831 Worksheet 1: the seven certified hires and their 2025 hours from
 * the payroll register. Jassen's reservation request was late, so the FTB
 * reserved no credit for him and he is not claimed.
 */
const homelessHiring: CaHomelessHiringBusinessFactValue = {
  owner: "taxpayer",
  wagesDeductedOn: "schedule_c",
  eligibleIndividuals: [
    { name: "Rhosen Arlay", hoursWorked: 2150, tentativeCreditReservation: true },
    { name: "Mirelle Daskin", hoursWorked: 2000, tentativeCreditReservation: true },
    { name: "Teodor Wynne", hoursWorked: 1620, tentativeCreditReservation: true },
    { name: "Ilsabet Corran", hoursWorked: 1240, tentativeCreditReservation: true },
    { name: "Fenwick Hale", hoursWorked: 760, tentativeCreditReservation: true },
    { name: "Dorrie Paske", hoursWorked: 430, tentativeCreditReservation: true },
    { name: "Jassen Ulmer", hoursWorked: 1100, tentativeCreditReservation: false },
  ],
};

/* Line 2: a catering partnership he owns part of also claimed the credit and passed it through. */
const passThrough: CaHomelessHiringPassThroughFactValue = {
  entityName: "Brightwater Kitchen Partners LP",
  entityId: "84-2207719",
  credit: 1250.6,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 12000 }],
  ["2025-q2", { date: "2025-06-16", amount: 12000 }],
  ["2025-q3", { date: "2025-09-15", amount: 12000 }],
  ["2025-q4", { date: "2026-01-15", amount: 12000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: VANIN_USER_ID, taxYear: VANIN_TAX_YEAR, suffix, value });

export const vaninFacts: TaxFactRow[] = [
  idFact("name.first", "Vanin"),
  idFact("name.last", "Talmour"),
  idFact("ssn", "400-00-3831"),
  idFact("dob", "08/22/1976"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Alameda"),
  idFact("occupation", "Baker"),
  idFact("phone", "510-555-0144"),
  fact(
    "self_employment",
    makeBusinessFactKey("talmour-hearth"),
    bakery,
    `${VERBAL}: his books for Talmour Hearth Bakery.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: he owns the bakery; no one classifies him as an employee.`,
  ),
  fact(
    "self_employment",
    CA_HOMELESS_HIRING_KEYS.business,
    homelessHiring,
    `${VERBAL}: his payroll register, the HHTC certificates and the FTB reservation confirmations.`,
  ),
  fact(
    "state_local_tax",
    makeCaHomelessHiringPassThroughFactKey("brightwater-kitchen"),
    passThrough,
    `${VERBAL}: Schedule K-1 (565) from Brightwater Kitchen Partners LP.`,
  ),
  fact("other", CA_HOMELESS_HIRING_KEYS.carryover, 2000, "His filed 2024 FTB 3831, line 6."),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 44000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 205000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    9000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
