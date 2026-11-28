/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Bodewhin Arvanel runs a machine shop in Fresno, inside a designated
 * geographic area. She hired three qualified full-time employees and received
 * a Tentative Credit Reservation (TCR) for each. No input documents: the facts
 * are her payroll records, her TCR confirmations, the K-1 statement as she
 * reads it, her 2024 return and her answers. The K-1 partnership's income is
 * left out: the engine has no California K-1, so this scenario tests the
 * credit alone.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaNewEmploymentPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaNewEmploymentBusinessFactValue,
  type CaNewEmploymentPassThroughFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BODEWHIN_USER_ID = "bodewhin-synthetic";
export const BODEWHIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Bodewhin, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BODEWHIN_USER_ID,
  taxYear: BODEWHIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "4471 East Saginaw Way", city: "Fresno", state: "CA", zip: "93726" };

/* Her machine shop (Schedule C). She machines parts from her customers' metal, so she sells no goods. */
const shop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Machine shop",
  code: "332700",
  name: "Arvanel Precision Machining",
  address: { street: "1906 South Cherry Avenue", city: "Fresno", state: "CA", zip: "93721" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 1480000,
  expenses: {
    carAndTruck: 24000,
    wages: 790000,
    rentOtherProperty: 96000,
    supplies: 230000,
    utilities: 48000,
    insurance: 52000,
    taxesAndLicenses: 70000,
  },
  specifiedService: false,
  w2WagesPaid: 790000,
  qualifiedPropertyUbia: 0,
};

/*
 * FTB 3554: the shop's head count for 2022 (the base year: her first
 * qualified hire was in 2023, and "Once the base year is established, it does
 * not change") and for 2025, and the three qualified full-time employees of
 * 2025 from her TCR confirmations and payroll. The 2025 head count holds the
 * new hires: Tamsin (hired in March, 1,800 hours) is the 1,800 of the
 * part-year hourly list, Iselle (hired in July) the 26 salaried weeks, and
 * Corlan (hired in 2024, all of 2025) is one of the 12 full-year employees.
 */
const newEmployment: CaNewEmploymentBusinessFactValue = {
  owner: "taxpayer",
  tentativeCreditReservationForAll: true,
  sealIndustry: false,
  principalBusinessActivityCode: "332700",
  baseYear: "2022",
  baseYearHeadCount: {
    fullYearEmployees: 10,
    partYearHourlyHours: [1200, 2100],
    partYearSalariedWeeks: [30],
  },
  currentYearHeadCount: {
    fullYearEmployees: 12,
    partYearHourlyHours: [1000, 1800, 900],
    partYearSalariedWeeks: [26],
  },
  qualifiedEmployees: [
    {
      name: "Tamsin Oreval",
      hireDate: "2025-03-03",
      wagePeriods: [
        { hourlyWage: 27, hours: 1500 },
        { hourlyWage: 28.5, hours: 300 },
      ],
    },
    {
      name: "Corlan Veddes",
      hireDate: "2024-06-10",
      wagePeriods: [{ hourlyWage: 30, hours: 2000 }],
    },
    {
      name: "Iselle Marrow",
      hireDate: "2025-07-07",
      wagePeriods: [{ annualSalary: 70000, hours: 1040 }],
    },
  ],
};

/* Line 22: a tool partnership she owns part of also claimed the credit and passed it through. */
const passThrough: CaNewEmploymentPassThroughFactValue = {
  entityName: "Sycamore Tool Partners LP",
  entityId: "84-3916622",
  credit: 812.4,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 10000 }],
  ["2025-q2", { date: "2025-06-16", amount: 10000 }],
  ["2025-q3", { date: "2025-09-15", amount: 10000 }],
  ["2025-q4", { date: "2026-01-15", amount: 10000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BODEWHIN_USER_ID, taxYear: BODEWHIN_TAX_YEAR, suffix, value });

export const bodewhinFacts: TaxFactRow[] = [
  idFact("name.first", "Bodewhin"),
  idFact("name.last", "Arvanel"),
  idFact("ssn", "400-00-3554"),
  idFact("dob", "03/14/1979"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Machinist"),
  idFact("phone", "559-555-0193"),
  fact(
    "self_employment",
    makeBusinessFactKey("arvanel-precision"),
    shop,
    `${VERBAL}: her books for Arvanel Precision Machining.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: she owns the shop; no one classifies her as an employee.`,
  ),
  fact(
    "self_employment",
    CA_NEW_EMPLOYMENT_KEYS.business,
    newEmployment,
    `${VERBAL}: her payroll register and the FTB TCR confirmations for three hires.`,
  ),
  fact(
    "state_local_tax",
    makeCaNewEmploymentPassThroughFactKey("sycamore-tool"),
    passThrough,
    `${VERBAL}: Schedule K-1 (565) from Sycamore Tool Partners LP.`,
  ),
  fact("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 1500, "Her filed 2024 FTB 3554, line 26."),
  fact(
    "other",
    CA_NEW_EMPLOYMENT_KEYS.recapture,
    640,
    `${VERBAL}: a 2023 qualified hire she let go in 2025 for lack of work; her FTB 3554 records of that employee's credit.`,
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 36000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 158000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    7000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
