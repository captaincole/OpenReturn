/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents are made: the K-1 facts are the boxes as the K-1s would
 * print them, and the business and the Form 8990 answers are the taxpayer's
 * own statements from the books and last year's return.
 */

import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeSCorporationK1FactKey,
  type BusinessFactValue,
  type BusinessInterestLimitFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const COLINDA_USER_ID = "colinda-integration";
export const COLINDA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: COLINDA_USER_ID,
  taxYear: COLINDA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const COLINDA = {
  firstName: "Colinda",
  lastName: "Ashgrove",
  ssn: "400-00-8990",
  street: "908 Caprock Industrial Drive",
  city: "Amarillo",
  state: "TX",
  zip: "79118",
};

export const BUSINESS_KEY = makeBusinessFactKey("ashgrove-fleet-leasing");

/*
 * A truck and trailer leasing business. It leases, it sells no goods. Line
 * 16b holds the floor plan line of credit on the trailers it holds for lease
 * ($600,000 of interest) and the term loans; line 6 holds $150,000 of interest
 * that lessees pay on late balances.
 */
const leasing: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Truck and trailer leasing",
  code: "532120",
  name: "Ashgrove Fleet Leasing",
  ein: "00-0008990",
  address: { street: COLINDA.street, city: COLINDA.city, state: COLINDA.state, zip: COLINDA.zip },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  allInvestmentAtRisk: true,
  grossReceipts: 32000000,
  otherIncome: 150000,
  expenses: {
    depreciation: 6000000,
    insurance: 1500000,
    mortgageInterest: 1200000,
    otherInterest: 4800000,
    rentOtherProperty: 2000000,
    repairs: 3000000,
    taxesAndLicenses: 800000,
    utilities: 400000,
    wages: 9000000,
  },
  specifiedService: false,
  w2WagesPaid: 9000000,
  qualifiedPropertyUbia: 48000000,
};

const JUNIPER_ID = "juniper-haulage";
const MESQUITE_ID = "mesquite-storage";
const PECOS_ID = "pecos-valley-logistics";

/* A partnership subject to the limit that allocates excess business interest expense (box 13 code K). */
const juniperK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Juniper Haulage Partners LP",
  entityEin: "00-0008991",
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 20,
  lossPercent: 20,
  capitalPercent: 20,
  boxes: [
    { box: "1", amount: 50000 },
    { box: "13", code: "K", amount: 90000 },
  ],
};

/* A partnership with excess taxable income and excess business interest income (box 20 codes AE, AF). */
const mesquiteK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Mesquite Storage Partners LLC",
  entityEin: "00-0008992",
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 25,
  lossPercent: 25,
  capitalPercent: 25,
  boxes: [
    { box: "1", amount: 80000 },
    { box: "20", code: "AE", amount: 200000 },
    { box: "20", code: "AF", amount: 15000 },
  ],
};

/* An S corporation with excess taxable income and excess business interest income (box 17 codes AA, AB). */
const pecosK1: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Pecos Valley Logistics, Inc.",
  entityEin: "00-0008993",
  finalK1: false,
  amendedK1: false,
  allocationPercent: 30,
  sharesAtStart: 300,
  sharesAtEnd: 300,
  boxes: [
    { box: "1", amount: 60000 },
    { box: "17", code: "AA", amount: 120000 },
    { box: "17", code: "AB", amount: 10000 },
  ],
};

const juniperHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 400000,
};

const mesquiteHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 300000,
};

const pecosHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  stockBasisAtStart: 250000,
  stockAcquiredAs: "original_shareholder",
};

/*
 * Form 8990 answers: average gross receipts of $32.5 million for 2022 to 2024
 * (above the $31 million test, so the limit applies), not a tax shelter, last
 * year's line 31 of $400,000, the floor plan interest and the business
 * interest income in the business's lines, the partnerships and the S
 * corporation are subject to the limit themselves, and Juniper's $60,000 of
 * excess business interest expense from 2024 is not yet treated as paid (last
 * year's Schedule A column (i)).
 */
export const JUNIPER_K1_KEY = makePartnershipK1FactKey(JUNIPER_ID);
export const MESQUITE_K1_KEY = makePartnershipK1FactKey(MESQUITE_ID);

const answers: BusinessInterestLimitFactValue = {
  averageAnnualGrossReceipts: 32500000,
  taxShelter: false,
  priorYearCarryforward: 400000,
  carryforwardBusinessKey: BUSINESS_KEY,
  floorPlanInterest: [{ businessKey: BUSINESS_KEY, amount: 600000 }],
  businessInterestIncome: [{ businessKey: BUSINESS_KEY, amount: 150000 }],
  passThroughsSubjectToLimit: true,
  partnershipCarryforwards: [{ k1Key: JUNIPER_K1_KEY, amount: 60000 }],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: COLINDA_USER_ID, taxYear: COLINDA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";
const k1Note = (entity: string) => `Schedule K-1 from ${entity} (boxes as printed).`;

export const colindaFacts: TaxFactRow[] = [
  idFact("name.first", COLINDA.firstName),
  idFact("name.last", COLINDA.lastName),
  idFact("ssn", COLINDA.ssn),
  idFact("dob", "04/22/1968"),
  idFact("address.street", COLINDA.street),
  idFact("address.city", COLINDA.city),
  idFact("address.state", COLINDA.state),
  idFact("address.zip", COLINDA.zip),
  idFact("occupation", "Fleet leasing owner"),
  idFact("phone", "806-555-0189"),
  fact("self_employment", BUSINESS_KEY, leasing, `${VERBAL}: the leasing business's books.`),
  fact(
    "k1",
    makePartnershipK1FactKey(JUNIPER_ID),
    juniperK1,
    k1Note("Juniper Haulage Partners LP"),
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(JUNIPER_ID),
    juniperHolding,
    `${VERBAL}: last year's Form 8990 Schedule A.`,
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(MESQUITE_ID),
    mesquiteK1,
    k1Note("Mesquite Storage Partners LLC"),
  ),
  fact("k1", makeK1HoldingFactKey(MESQUITE_ID), mesquiteHolding, VERBAL),
  fact("k1", makeSCorporationK1FactKey(PECOS_ID), pecosK1, k1Note("Pecos Valley Logistics, Inc.")),
  fact("k1", makeK1HoldingFactKey(PECOS_ID), pecosHolding, VERBAL),
  fact(
    "other",
    BUSINESS_INTEREST_LIMIT_KEY,
    answers,
    `${VERBAL}: the gross receipts worksheet and last year's Form 8990 line 31.`,
  ),
];
