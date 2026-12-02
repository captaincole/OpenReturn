/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents are made: the 1099-INT and K-1 facts are the boxes as the
 * documents would print them, and the business and the Form 8990 answers are
 * the taxpayer's own statements from the books.
 */

import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeBusinessFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeSCorporationK1FactKey,
  type BusinessFactValue,
  type BusinessInterestLimitFactValue,
  type InterestFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DELANA_USER_ID = "delana-integration";
export const DELANA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DELANA_USER_ID,
  taxYear: DELANA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DELANA = {
  firstName: "Delana",
  lastName: "Brightwater",
  ssn: "400-00-8995",
  street: "4120 Brazos Freight Road",
  city: "Waco",
  state: "TX",
  zip: "76705",
};

export const BUSINESS_KEY = makeBusinessFactKey("brightwater-truck-rental");

/*
 * A truck rental business that sells no goods. Line 16b holds $100,000 of
 * floor plan interest on the trucks it holds for rent; line 6 holds $40,000 of
 * interest renters pay on late balances.
 */
const rental: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Truck rental",
  code: "532120",
  name: "Brightwater Truck Rental",
  ein: "00-0008995",
  address: { street: DELANA.street, city: DELANA.city, state: DELANA.state, zip: DELANA.zip },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  allInvestmentAtRisk: true,
  grossReceipts: 31500000,
  otherIncome: 40000,
  expenses: {
    depreciation: 5000000,
    insurance: 1000000,
    mortgageInterest: 300000,
    otherInterest: 900000,
    rentOtherProperty: 1500000,
    repairs: 2500000,
    taxesAndLicenses: 600000,
    utilities: 300000,
    wages: 8000000,
  },
  specifiedService: false,
  w2WagesPaid: 8000000,
  qualifiedPropertyUbia: 30000000,
};

const BRAZOS_ID = "brazos-yard-partners";
const WACO_ID = "waco-dispatch";

/* A partnership with excess taxable income and excess business interest income (box 20 codes AE, AF). */
const brazosK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Brazos Yard Partners LP",
  entityEin: "00-0008996",
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 15,
  lossPercent: 15,
  capitalPercent: 15,
  boxes: [
    { box: "1", amount: 30000 },
    { box: "20", code: "AE", amount: 50000 },
    { box: "20", code: "AF", amount: 5000 },
  ],
};

/* An S corporation with excess taxable income and excess business interest income (box 17 codes AA, AB). */
const wacoK1: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Waco Dispatch Services, Inc.",
  entityEin: "00-0008997",
  finalK1: false,
  amendedK1: false,
  allocationPercent: 40,
  sharesAtStart: 400,
  sharesAtEnd: 400,
  boxes: [
    { box: "1", amount: 20000 },
    { box: "17", code: "AA", amount: 40000 },
    { box: "17", code: "AB", amount: 2000 },
  ],
};

const brazosHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 150000,
};

const wacoHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  stockBasisAtStart: 90000,
  stockAcquiredAs: "original_shareholder",
};

/* Savings at a bank: income not allocable to a trade or business. */
const savings: InterestFactValue = {
  payerName: "Heart of Texas Savings Bank",
  payerTin: "00-0008998",
  box1: 25000,
};

/*
 * Form 8990 answers: average gross receipts of $31.2 million for 2022 to 2024
 * (above the $31 million test), not a tax shelter, no carryforward, the floor
 * plan interest and the business interest income in the business's lines, and
 * the partnership and the S corporation are subject to the limit themselves.
 */
const answers: BusinessInterestLimitFactValue = {
  averageAnnualGrossReceipts: 31200000,
  taxShelter: false,
  floorPlanInterest: [{ businessKey: BUSINESS_KEY, amount: 100000 }],
  businessInterestIncome: [{ businessKey: BUSINESS_KEY, amount: 40000 }],
  passThroughsSubjectToLimit: true,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DELANA_USER_ID, taxYear: DELANA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";
const k1Note = (entity: string) => `Schedule K-1 from ${entity} (boxes as printed).`;

export const delanaFacts: TaxFactRow[] = [
  idFact("name.first", DELANA.firstName),
  idFact("name.last", DELANA.lastName),
  idFact("ssn", DELANA.ssn),
  idFact("dob", "11/09/1974"),
  idFact("address.street", DELANA.street),
  idFact("address.city", DELANA.city),
  idFact("address.state", DELANA.state),
  idFact("address.zip", DELANA.zip),
  idFact("occupation", "Truck rental owner"),
  idFact("phone", "254-555-0143"),
  fact("self_employment", BUSINESS_KEY, rental, `${VERBAL}: the rental business's books.`),
  fact(
    "investment_income",
    makeInterestFactKey("heart-of-texas-savings"),
    savings,
    "1099-INT from Heart of Texas Savings Bank.",
  ),
  fact("k1", makePartnershipK1FactKey(BRAZOS_ID), brazosK1, k1Note("Brazos Yard Partners LP")),
  fact("k1", makeK1HoldingFactKey(BRAZOS_ID), brazosHolding, VERBAL),
  fact("k1", makeSCorporationK1FactKey(WACO_ID), wacoK1, k1Note("Waco Dispatch Services, Inc.")),
  fact("k1", makeK1HoldingFactKey(WACO_ID), wacoHolding, VERBAL),
  fact("other", BUSINESS_INTEREST_LIMIT_KEY, answers, `${VERBAL}: the gross receipts worksheet.`),
];
