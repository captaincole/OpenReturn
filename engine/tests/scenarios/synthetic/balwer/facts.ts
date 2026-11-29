/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Balwer Quillon runs a valve factory in Fresno as a sole proprietor. GO-Biz
 * awarded the factory two California Competes Tax Credit agreements; he also
 * owns shares of an S corporation that passes a credit through, carries three
 * rows of credit from earlier years, and the Committee recaptured part of an
 * earlier agreement in 2025. He owns part of an LLC that passes a prison
 * inmate labor credit through. No
 * input documents: the agreements are contracts with GO-Biz, not FTB forms,
 * and the K-1s are his answers. The K-1 income is left out: the engine has no
 * California K-1, so this scenario tests the credits.
 */

import {
  CA_COMPETES_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_PAYMENT_KEYS,
  CA_PRISON_INMATE_LABOR_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaCompetesAgreementFactKey,
  makeCaCompetesPassThroughFactKey,
  makeCaPrisonInmateLaborPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaCompetesAgreementFactValue,
  type CaCompetesCarryoverRow,
  type CaCompetesPassThroughFactValue,
  type CaCompetesRecaptureFactValue,
  type CaPrisonInmateLaborPassThroughFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BALWER_USER_ID = "balwer-synthetic";
export const BALWER_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Balwer, 2026-11-28";
const LAST_3531 = "His filed 2024 FTB 3531, Part IV column (e)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BALWER_USER_ID,
  taxYear: BALWER_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "5127 N Fruit Ave", city: "Fresno", state: "CA", zip: "93711" };
const PLANT = { street: "3390 S Golden State Blvd", city: "Fresno", state: "CA", zip: "93725" };

/* His valve factory (Schedule C). */
const factory: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Industrial valve manufacturing",
  code: "332911",
  name: "Quillon Valve Works",
  address: PLANT,
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 940000,
  expenses: {
    wages: 460000,
    rentOtherProperty: 84000,
    supplies: 71000,
    utilities: 38000,
    insurance: 22000,
    taxesAndLicenses: 15000,
    office: 4000,
  },
  specifiedService: false,
  w2WagesPaid: 460000,
  qualifiedPropertyUbia: 0,
};

/* Line 1a: the 2023 agreement for the new machining line; the 2025 milestones were met. */
const machiningLine: CaCompetesAgreementFactValue = {
  agreementNumber: "230731-0001",
  creditEarned: 12000,
  milestonesFromMoreThanOneYear: false,
};

/* Line 1b: the 2024 agreement; GO-Biz certified the 2024 and 2025 hiring milestones together in 2025. */
const foundryExpansion: CaCompetesAgreementFactValue = {
  agreementNumber: "241188-0002",
  creditEarned: 4000,
  milestonesFromMoreThanOneYear: true,
};

/* Line 4a: the S corporation he owns shares of holds its own agreement. */
const passThrough: CaCompetesPassThroughFactValue = {
  entityName: "Kings River Castings, Inc.",
  entityIdType: "ca_corporation_number",
  entityId: "4473531",
  agreementNumber: "220412-0001",
  yearEarned: 2025,
  credit: 2500.4,
};

/*
 * Line 6 and Part IV: what his 2024 FTB 3531 carried, by agreement and year.
 * The 2019 row is in its sixth and last year; the 2021 row is what is left
 * after the recapture below.
 */
const carryovers: CaCompetesCarryoverRow[] = [
  { agreementNumber: "230731-0001", yearEarned: 2023, amount: 3200 },
  { agreementNumber: "210519-0003", yearEarned: 2021, amount: 1800 },
  { agreementNumber: "190263-0001", yearEarned: 2019, amount: 700 },
];

/* Part III: the Committee recaptured part of his 2021 agreement for the jobs not kept in 2025. */
const recapture: CaCompetesRecaptureFactValue = { recaptured: 6000, previouslyUsed: 4500 };

/* An LLC he owns part of runs a joint venture crew and passed its credit through. */
const prisonLabor: CaPrisonInmateLaborPassThroughFactValue = {
  entityName: "San Joaquin Pallet Partners LLC",
  entityId: "201911403531",
  credit: 600,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 16000 }],
  ["2025-q2", { date: "2025-06-16", amount: 16000 }],
  ["2025-q3", { date: "2025-09-15", amount: 16000 }],
  ["2025-q4", { date: "2026-01-15", amount: 16000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BALWER_USER_ID, taxYear: BALWER_TAX_YEAR, suffix, value });

const competesFacts: TaxFactRow[] = [
  fact(
    "state_local_tax",
    makeCaCompetesAgreementFactKey("machining-line"),
    machiningLine,
    `${VERBAL}: CCTC Allocation Agreement 230731-0001 and GO-Biz's 2025 milestone letter.`,
  ),
  fact(
    "state_local_tax",
    makeCaCompetesAgreementFactKey("foundry-expansion"),
    foundryExpansion,
    `${VERBAL}: CCTC Allocation Agreement 241188-0002 and GO-Biz's 2025 milestone letter.`,
  ),
  fact(
    "state_local_tax",
    makeCaCompetesPassThroughFactKey("kings-river"),
    passThrough,
    "Schedule K-1 (100S) from Kings River Castings, Inc., credits line and its statement.",
  ),
  fact("other", CA_COMPETES_KEYS.carryovers, carryovers, LAST_3531),
  fact(
    "state_local_tax",
    CA_COMPETES_KEYS.recapture,
    recapture,
    `${VERBAL}: the Committee's 2025 recapture resolution for agreement 210519-0003; his 2021 to 2024 returns used $4,500 of it.`,
  ),
];

export const balwerFacts: TaxFactRow[] = [
  idFact("name.first", "Balwer"),
  idFact("name.last", "Quillon"),
  idFact("ssn", "400-00-3531"),
  idFact("dob", "02/23/1968"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Valve manufacturer"),
  idFact("phone", "559-555-0131"),
  fact(
    "self_employment",
    makeBusinessFactKey("quillon-valve"),
    factory,
    `${VERBAL}: his books for Quillon Valve Works.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: he owns the factory; no one classifies him as an employee.`,
  ),
  ...competesFacts,
  fact(
    "self_employment",
    CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages,
    { wages: 0 },
    `${VERBAL}: the factory pays no wages under a joint venture agreement.`,
  ),
  fact(
    "state_local_tax",
    makeCaPrisonInmateLaborPassThroughFactKey("san-joaquin-pallet"),
    prisonLabor,
    "Schedule K-1 (568) from San Joaquin Pallet Partners LLC and its statement.",
  ),
  fact("other", CA_PRISON_INMATE_LABOR_KEYS.carryover, 0, "Verbal: no FTB 3507 in 2024."),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 58000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 241000, `${VERBAL}: 2024 Form 1040.`),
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
