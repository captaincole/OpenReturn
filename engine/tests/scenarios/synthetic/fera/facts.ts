/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * consulting firm is what Fera states from its books and payroll; no official
 * form holds it. The Schedule K-1 (Form 1120-S) is a made PDF in docs/
 * (generate-docs.ts).
 */

import {
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FERA_USER_ID = "fera-synthetic";
export const FERA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FERA_USER_ID,
  taxYear: FERA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const FERA = {
  firstName: "Fera",
  lastName: "Talvenor",
  ssn: "400-00-8995",
  street: "2716 Brazos Bend Drive",
  city: "Austin",
  state: "TX",
  zip: "78746",
};

export const ADVISORY_ID = "talvenor-strategy-advisors";
export const ADVISORY_KEY = makeBusinessFactKey(ADVISORY_ID);
export const CLINIC_ID = "lakeline-physical-therapy";
export const CLINIC_EIN = "00-0089951";

/*
 * Her management consulting firm (Schedule C): advice and counsel to clients, a
 * consulting SSTB (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b07).
 * Two analysts on payroll. Its computers and furniture were expensed under
 * section 179 in 2022: no depreciation this year, but still qualified property
 * (UBIA) inside the 10-year depreciable period (::b26).
 */
export const advisory: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Management consulting",
  code: "541610",
  name: "Talvenor Strategy Advisors",
  ein: "00-0089950",
  address: { street: "600 Congress Avenue, Suite 1400", city: "Austin", state: "TX", zip: "78701" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 420_000,
  expenses: {
    advertising: 6_000,
    insurance: 9_500,
    legalAndProfessional: 12_000,
    office: 7_400,
    rentOtherProperty: 36_000,
    supplies: 3_100,
    taxesAndLicenses: 5_200,
    travel: 18_800,
    utilities: 2_400,
    // One analyst on payroll; the research associates are contractors (no W-2).
    wages: 52_000,
    contractLabor: 52_600,
  },
  specifiedService: true,
  w2WagesPaid: 52_000,
  qualifiedPropertyUbia: 48_000,
};

/*
 * A physical therapy clinic, an S corporation she owns a quarter of and helps
 * run as its business manager: a health SSTB (::b06). The K-1's box 17 code V
 * statement marks it an SSTB.
 */
export const clinicK1: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Lakeline Physical Therapy, Inc.",
  entityEin: CLINIC_EIN,
  finalK1: false,
  amendedK1: false,
  allocationPercent: 25,
  sharesAtStart: 250,
  sharesAtEnd: 250,
  boxes: [
    { box: "1", amount: 38_400 },
    { box: "17", code: "V" },
  ],
  section199A: {
    businessName: "Lakeline Physical Therapy, Inc.",
    qualifiedBusinessIncome: 38_400,
    w2Wages: 92_000,
    qualifiedPropertyUbia: 210_000,
    specifiedService: true,
  },
};

const clinicHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  stockBasisAtStart: 61_000,
  stockAcquiredAs: "purchased",
};

export const WEALTH_ID = "hill-country-wealth-partners";
export const WEALTH_EIN = "00-0089952";

/*
 * A wealth management firm, an S corporation she owns a tenth of and advises
 * on its client strategy: a financial services SSTB (::b09). Its statement marks
 * it an SSTB.
 */
export const wealthK1: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Hill Country Wealth Partners, Inc.",
  entityEin: WEALTH_EIN,
  finalK1: false,
  amendedK1: false,
  allocationPercent: 10,
  sharesAtStart: 100,
  sharesAtEnd: 100,
  boxes: [
    { box: "1", amount: 12_600 },
    { box: "17", code: "V" },
  ],
  section199A: {
    businessName: "Hill Country Wealth Partners, Inc.",
    qualifiedBusinessIncome: 12_600,
    w2Wages: 8_000,
    qualifiedPropertyUbia: 5_000,
    specifiedService: true,
  },
};

const wealthHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  stockBasisAtStart: 24_000,
  stockAcquiredAs: "purchased",
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 18_500 }],
  ["2025-06", { date: "2025-06-16", amount: 18_500 }],
  ["2025-09", { date: "2025-09-15", amount: 18_500 }],
  ["2026-01", { date: "2026-01-15", amount: 18_500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FERA_USER_ID, taxYear: FERA_TAX_YEAR, suffix, value });

export const feraFacts: TaxFactRow[] = [
  idFact("name.first", FERA.firstName),
  idFact("name.last", FERA.lastName),
  idFact("ssn", FERA.ssn),
  idFact("dob", "03/21/1979"),
  idFact("address.street", FERA.street),
  idFact("address.city", FERA.city),
  idFact("address.state", FERA.state),
  idFact("address.zip", FERA.zip),
  idFact("occupation", "Management consultant"),
  idFact("phone", "512-555-0189"),
  fact("self_employment", ADVISORY_KEY, advisory, `${VERBAL}: the firm's books and payroll.`),
  fact(
    "k1",
    makeSCorporationK1FactKey(CLINIC_ID),
    clinicK1,
    "Schedule K-1 (Form 1120-S) (docs/01-schedule-k1-lakeline-physical-therapy.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(CLINIC_ID), clinicHolding, VERBAL),
  fact(
    "k1",
    makeSCorporationK1FactKey(WEALTH_ID),
    wealthK1,
    "Schedule K-1 (Form 1120-S) (docs/02-schedule-k1-hill-country-wealth-partners.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(WEALTH_ID), wealthHolding, VERBAL),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
