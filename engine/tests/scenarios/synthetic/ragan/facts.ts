/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * lab and its research are what Ragan states from the lab's books, payroll
 * and research records; no official form holds them. The Schedule K-1 (Form
 * 1065) is a made PDF in docs/ (generate-docs.ts). The California K-1 of the
 * same partnership, with its California research credit, is her answer: the
 * engine does not read a California K-1.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_RESEARCH_CREDIT_KEYS,
  RESEARCH_CREDIT_KEY,
  makeBusinessFactKey,
  makeCaResearchPassThroughFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type CaResearchCreditFactValue,
  type CaResearchPassThroughFactValue,
  type DatedAmountFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type ResearchCreditFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const RAGAN_USER_ID = "ragan-synthetic";
export const RAGAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: RAGAN_USER_ID,
  taxYear: RAGAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const RAGAN = {
  firstName: "Ragan",
  lastName: "Stellmark",
  ssn: "400-00-3523",
  street: "2214 Juniper Street",
  city: "San Diego",
  state: "CA",
  zip: "92104",
};

export const LAB_ID = "stellmark-acoustics-lab";
export const LAB_KEY = makeBusinessFactKey(LAB_ID);
export const SONAR_ID = "torrey-pines-sonar-partners";
export const SONAR_EIN = "00-0003524";

/* Her acoustics laboratory (Schedule C) in San Diego, which designs hydrophones. */
export const lab: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Acoustic sensor design",
  code: "541715",
  name: "Stellmark Acoustics Lab",
  ein: "00-0003523",
  address: { street: "4180 La Jolla Village Drive", city: "San Diego", state: "CA", zip: "92037" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 700000,
  expenses: {
    contractLabor: 50000,
    insurance: 12000,
    legalAndProfessional: 6000,
    office: 5000,
    rentOtherProperty: 48000,
    supplies: 60000,
    taxesAndLicenses: 30000,
    utilities: 9000,
    // Line 26 before the research credit: every wage the lab paid.
    wages: 300000,
  },
  specifiedService: false,
  w2WagesPaid: 300000,
  qualifiedPropertyUbia: 0,
};

/*
 * The research of 2025 (Form 6765), Section A. No section 280C election, so
 * line 28 comes off the lab's wages. 2025 is the lab's 4th tax year with
 * QREs: its fixed-base percentage is 3%. Part of the contract research was
 * done in Oregon.
 */
export const research: ResearchCreditFactValue = {
  businessKey: LAB_KEY,
  reducedCreditElection: false,
  controlledGroup: false,
  method: "regular",
  expenses: {
    wages: 150000,
    supplies: 20000,
    computerRental: 6000,
    contractResearch: { researchConsortium: 10000, other: 40000 },
  },
  businessComponentCount: 3,
  fixedBase: { kind: "start_up", yearWithQres: 4 },
  grossReceiptsPriorYears: [500000, 560000, 620000, 660000],
  acquiredOrDisposed: false,
  newExpenseCategories: false,
  attributableTaxableIncome: 180000,
};

/*
 * The California research (FTB 3523), Section A, no section 280C election.
 * Wages, supplies, computer rental and the consortium payments are all for
 * research in California, so the California fact states only the contract
 * research done in California ($30,000 of the $40,000) and the 2021 to 2024
 * sales delivered to California customers. The fixed-base percentage is the
 * federal fact's (a start-up's 3%).
 */
export const californiaResearch: CaResearchCreditFactValue = {
  method: "regular",
  reducedCreditElection: false,
  expenses: { contractResearch: { other: 30000 } },
  grossReceiptsPriorYears: [300000, 340000, 380000, 400000],
};

/* The sonar partnership she helps run: ordinary income only on the federal K-1. */
export const sonarK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Torrey Pines Sonar Partners LP",
  entityEin: SONAR_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 5,
  lossPercent: 5,
  capitalPercent: 5,
  boxes: [
    { box: "1", amount: 20000 },
    { box: "20", code: "Z" },
  ],
  section199A: {
    businessName: "Torrey Pines Sonar Partners LP",
    qualifiedBusinessIncome: 20000,
    w2Wages: 60000,
    qualifiedPropertyUbia: 0,
    specifiedService: false,
  },
};

const sonarHolding: K1HoldingFactValue = {
  // The California Schedule K-1 shows no adjustment on the Schedule E items (Schedule CA line 5).
  californiaScheduleEAdjustment: 0,
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 50000,
};

/*
 * The partnership's California research credit, as its Schedule K-1 (565)
 * prints it, with the reduction already left out by the partnership (it did
 * not elect it). Its 2024 credit left $500 over, which she carries.
 */
const sonarCaliforniaCredit: CaResearchPassThroughFactValue = {
  entityName: "Torrey Pines Sonar Partners LP",
  entityId: SONAR_EIN,
  credit: 2000,
  attributableTaxableIncome: 20000,
  carryover: 500,
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 9000 }],
  ["2025-06", { date: "2025-06-16", amount: 9000 }],
  ["2025-09", { date: "2025-09-15", amount: 9000 }],
  ["2026-01", { date: "2026-01-15", amount: 9000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: RAGAN_USER_ID, taxYear: RAGAN_TAX_YEAR, suffix, value });

export const raganFacts: TaxFactRow[] = [
  idFact("name.first", RAGAN.firstName),
  idFact("name.last", RAGAN.lastName),
  idFact("ssn", RAGAN.ssn),
  idFact("dob", "02/11/1981"),
  idFact("address.street", RAGAN.street),
  idFact("address.city", RAGAN.city),
  idFact("address.state", RAGAN.state),
  idFact("address.zip", RAGAN.zip),
  idFact("address.county", "San Diego"),
  idFact("occupation", "Acoustics engineer"),
  idFact("phone", "619-555-0135"),
  fact("self_employment", LAB_KEY, lab, `${VERBAL}: the lab's books and payroll.`),
  fact("self_employment", RESEARCH_CREDIT_KEY, research, `${VERBAL}: the lab's research records.`),
  fact(
    "self_employment",
    CA_RESEARCH_CREDIT_KEYS.ownResearch,
    californiaResearch,
    `${VERBAL}: the research records by state, and sales by ship-to state.`,
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(SONAR_ID),
    sonarK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-torrey-pines-sonar-partners.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(SONAR_ID), sonarHolding, VERBAL),
  fact(
    "state_local_tax",
    makeCaResearchPassThroughFactKey(SONAR_ID),
    sonarCaliforniaCredit,
    `${VERBAL}: the partnership's Schedule K-1 (565), and its 2024 carryover.`,
  ),
  fact(
    "other",
    CA_RESEARCH_CREDIT_KEYS.carryover,
    1000,
    `${VERBAL}: her 2024 FTB 3523 line 42, less the partnership's $500.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: self-employed for California too.`,
  ),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
