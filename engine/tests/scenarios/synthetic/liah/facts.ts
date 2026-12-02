/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Liah Varrow runs a licensed cannabis retail store in Oakland as a sole
 * proprietor (Type-10 license). She obtained a tentative credit reservation
 * for the High-Road Cannabis Tax Credit and pays her full-time staff with
 * group health insurance and a retirement plan. No input documents: the facts
 * are the store's payroll and books, the FTB's TCR confirmation, a K-1
 * statement as she reads it, her 2024 returns and her answers. The K-1
 * partnership's income is left out: the engine has no California K-1, so the
 * K-1 tests the credit alone (as graendal does).
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_HIGH_ROAD_CANNABIS_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaCannabisActivityFactKey,
  makeCaHighRoadCannabisCompensationFactKey,
  makeCaHighRoadCannabisPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeOtherStateTaxFactKey,
  type BusinessFactValue,
  type CaCannabisActivityFactValue,
  type CaHighRoadCannabisBusinessFactValue,
  type CaHighRoadCannabisCompensationFactValue,
  type CaHighRoadCannabisPassThroughFactValue,
  type OtherStateTaxFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const LIAH_USER_ID = "liah-synthetic";
export const LIAH_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Liah, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LIAH_USER_ID,
  taxYear: LIAH_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "2715 Linden Street", city: "Oakland", state: "CA", zip: "94607" };

export const STORE_ID = "varrow-wellness";
const STORE_KEY = makeBusinessFactKey(STORE_ID);
const ACTIVITY_KEY = makeCaCannabisActivityFactKey(STORE_ID);

/*
 * The store, cash method. Gross receipts are after the cost of the cannabis
 * it sells (README.md): the engine's Schedule C has no Part III. Wages,
 * benefits and the safety and training costs are business expenses, so the
 * credit reduces them for California.
 */
const store: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Cannabis retail store",
  code: "453990",
  name: "Varrow Wellness Collective",
  address: { street: "410 Broadway", city: "Oakland", state: "CA", zip: "94607" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 1020000,
  expenses: {
    employeeBenefitPrograms: 32200,
    insurance: 18000,
    pensionAndProfitSharing: 7872,
    rentOtherProperty: 96000,
    supplies: 9800,
    taxesAndLicenses: 42000,
    utilities: 14400,
    wages: 391300,
  },
  otherExpenses: [
    { description: "Security guards, cameras and safety gear", amount: 38450.25 },
    { description: "Apprenticeship and safety training", amount: 12600 },
  ],
  specifiedService: false,
  w2WagesPaid: 391300,
  qualifiedPropertyUbia: 0,
};

/* FTB 4197's CBIS row: the store is a commercial cannabis activity; its only California credit is FTB 3820's. */
const activity: CaCannabisActivityFactValue = {
  businessKey: STORE_KEY,
  creditsGenerated: 0,
  creditsClaimedUsed: 0,
};

/* FTB 3820 Part I and lines 2 and 3, from the license, the TCR confirmation and the books. */
const highRoad: CaHighRoadCannabisBusinessFactValue = {
  licenseName: "Varrow Wellness Collective",
  licenseType: "type_10_retailer",
  licenseNumber: "C10-0003820-LIC",
  obtainedTcr: true,
  tcrConfirmationNumber: "38202507",
  providesHealthAndRetirement: true,
  activityKey: ACTIVITY_KEY,
  safetyExpenditures: 38450.25,
  workforceExpenditures: 12600,
};

/* Worksheet I: one row per full-time employee and rate, from payroll. */
const ROWS: Array<[string, CaHighRoadCannabisCompensationFactValue]> = [
  [
    "rennick-2025",
    {
      employeeName: "Rennick Ashdel",
      periodStart: "2025-01-01",
      periodEnd: "2025-12-31",
      hours: 2080,
      wages: 62400,
      healthInsurance: 6000,
      retirement: 1872,
    },
  ],
  [
    "mirel-first-half",
    {
      employeeName: "Mirel Vantosh",
      periodStart: "2025-01-01",
      periodEnd: "2025-06-30",
      hours: 1040,
      wages: 22880,
      healthInsurance: 3000,
    },
  ],
  [
    "mirel-second-half",
    {
      employeeName: "Mirel Vantosh",
      periodStart: "2025-07-01",
      periodEnd: "2025-12-31",
      hours: 1040,
      wages: 24960,
      healthInsurance: 3000,
      childcare: 1200,
    },
  ],
  [
    "daxen-2025",
    {
      employeeName: "Daxen Orrimar",
      periodStart: "2025-01-01",
      periodEnd: "2025-12-31",
      hours: 2080,
      wages: 114400,
      healthInsurance: 9000,
      retirement: 6000,
    },
  ],
  [
    "selene-2025",
    {
      employeeName: "Selene Quarthe",
      periodStart: "2025-01-01",
      periodEnd: "2025-12-31",
      hours: 2080,
      wages: 124800,
      healthInsurance: 9000,
    },
  ],
  [
    "tobin-2025",
    {
      employeeName: "Tobin Halvery",
      periodStart: "2025-01-01",
      periodEnd: "2025-12-31",
      hours: 1820,
      wages: 41860,
      healthInsurance: 1000,
    },
  ],
];

/* A second FTB 3820: a partnership she owns part of passed its credit through. */
const passThrough: CaHighRoadCannabisPassThroughFactValue = {
  entityName: "Harbor Light Dispensary LP",
  entityId: "202210738820",
  licenseNumber: "C10-0007310-LIC",
  tcrConfirmationNumber: "38207310",
  credit: 3412.6,
  carryover: 0,
};

/*
 * Utah nonresident return (Form TC-40): $25,000 of the store's profit is
 * from staff training it gave a Utah pharmacy under contract, in Utah.
 */
const utah: OtherStateTaxFactValue = {
  state: "UT",
  items: [
    { description: "Business income, Utah", californiaAmount: 25000, otherStateAmount: 25000 },
  ],
  taxPaid: 2150,
  otherStateAdjustedGrossIncome: 25000,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 22000 }],
  ["2025-q2", { date: "2025-06-16", amount: 22000 }],
  ["2025-q3", { date: "2025-09-15", amount: 22000 }],
  ["2025-q4", { date: "2026-01-15", amount: 22000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LIAH_USER_ID, taxYear: LIAH_TAX_YEAR, suffix, value });

export const liahFacts: TaxFactRow[] = [
  idFact("name.first", "Liah"),
  idFact("name.last", "Varrow"),
  idFact("ssn", "400-00-3820"),
  idFact("dob", "02/14/1979"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Alameda"),
  idFact("occupation", "Cannabis retailer"),
  idFact("phone", "510-555-0182"),
  fact("self_employment", STORE_KEY, store, `${VERBAL}: the store's books.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: she owns the store; an independent business for California too.`,
  ),
  fact("other", ACTIVITY_KEY, activity, `${VERBAL}: the store holds a DCC Type-10 license.`),
  fact(
    "self_employment",
    CA_HIGH_ROAD_CANNABIS_KEYS.business,
    highRoad,
    `${VERBAL}: the DCC license and the FTB's TCR confirmation of July 2025.`,
  ),
  ...ROWS.map(([slug, value]) =>
    fact(
      "self_employment",
      makeCaHighRoadCannabisCompensationFactKey(slug),
      value,
      `${VERBAL}: the store's payroll register and benefit invoices.`,
    ),
  ),
  fact(
    "state_local_tax",
    makeCaHighRoadCannabisPassThroughFactKey("harbor-light"),
    passThrough,
    "Schedule K-1 (565) from Harbor Light Dispensary LP and its statement.",
  ),
  fact("other", CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 4200, "Her filed 2024 FTB 3820, line 11."),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("ut"),
    utah,
    `${VERBAL}: from her 2025 Utah Form TC-40.`,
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 82000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 318000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    24000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
