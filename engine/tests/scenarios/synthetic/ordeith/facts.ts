/*
 * A made-up taxpayer (README.md): every name and amount is invented. She has
 * no input documents: the business, the royalty and both Forms 8873 are what
 * she states from her books and her pre-2005 contracts.
 */

import {
  EXTRATERRITORIAL_INCOME_CATEGORY,
  makeBusinessFactKey,
  makeExtraterritorialIncomeFactKey,
  makeRentalFactKey,
  RENTAL_KEYS,
  type BusinessFactValue,
  type ExtraterritorialIncomeFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ORDEITH_USER_ID = "ordeith-integration";
export const ORDEITH_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const STATED = "Stated by Ordeith";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ORDEITH_USER_ID,
  taxYear: ORDEITH_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ORDEITH = {
  firstName: "Ordeith",
  lastName: "Varrowcombe",
  ssn: "400-00-8873",
  street: "418 Cedar Terrace Lane",
  city: "Spokane",
  state: "WA",
  zip: "99203",
};

const BUSINESS_KEY = makeBusinessFactKey("varrowcombe-survey");
const ROYALTY_KEY = makeRentalFactKey("survey-software-license");

/* Her survey equipment leasing and engineering firm (Schedule C, no goods sold). */
const firm: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Survey equipment leasing and engineering",
  code: "541330",
  name: "Varrowcombe Survey and Engineering",
  address: { street: "900 Monroe Street", city: "Spokane", state: "WA", zip: "99201" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 190000,
  expenses: {
    contractLabor: 60000,
    rentOtherProperty: 12000,
    insurance: 6000,
    travel: 9000,
    supplies: 8000,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/* A royalty from survey software she wrote, licensed to a firm abroad. */
const royalty: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "royalties",
  royaltiesReceived: 20000,
  expenses: { legalAndProfessional: 2500 },
  royaltyActivity: "portfolio",
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  tradeOrBusiness: false,
};

/* Form 8873 for the firm: leases and services under contracts signed in 2004. */
const firmForm: ExtraterritorialIncomeFactValue = {
  activity: { kind: "business", businessKey: BUSINESS_KEY },
  transactionsAfterSept302000: true,
  transactionsBefore2005: true,
  elects942a3: true,
  electsFscTransactions: true,
  businessActivityCode: "541330",
  productLine: "Survey equipment leases and engineering services",
  reportingBasis: "aggregate_on_form",
  receipts: {
    leaseOrRental: 75000,
    leaseServices: 15000,
    engineeringOrArchitectural: 50000,
    managerial: 10000,
    foreignEconomicProcesses: 22500,
  },
  otherExpenses: { foreignTrade: 95000, foreignSaleAndLeasing: 87500 },
  boycottAndBribesReduction: 1250,
};

/* Form 8873 for the software royalty: a license signed in 2003. */
const royaltyForm: ExtraterritorialIncomeFactValue = {
  activity: { kind: "rental", rentalKey: ROYALTY_KEY },
  transactionsAfterSept302000: true,
  transactionsBefore2005: true,
  businessActivityCode: "533110",
  reportingBasis: "aggregate_on_form",
  receipts: { leaseOrRental: 20000 },
  otherExpenses: { foreignTrade: 2500, foreignSaleAndLeasing: 2500 },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ORDEITH_USER_ID, taxYear: ORDEITH_TAX_YEAR, suffix, value });

export const ordeithFacts: TaxFactRow[] = [
  idFact("name.first", ORDEITH.firstName),
  idFact("name.last", ORDEITH.lastName),
  idFact("ssn", ORDEITH.ssn),
  idFact("dob", "06/14/1961"),
  idFact("address.street", ORDEITH.street),
  idFact("address.city", ORDEITH.city),
  idFact("address.state", ORDEITH.state),
  idFact("address.zip", ORDEITH.zip),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "509-555-0188"),
  fact("self_employment", BUSINESS_KEY, firm, `${STATED}: the firm's 2025 books.`),
  fact("rental", ROYALTY_KEY, royalty, `${STATED}: the license statement from her licensee.`),
  fact(
    "rental",
    RENTAL_KEYS.paymentsRequire1099,
    false,
    `${STATED}: she paid no one for the royalty.`,
  ),
  fact(
    EXTRATERRITORIAL_INCOME_CATEGORY,
    makeExtraterritorialIncomeFactKey("survey-leases-and-engineering"),
    firmForm,
    `${STATED}: the firm's foreign contracts, signed in 2004, and its cost records.`,
  ),
  fact(
    EXTRATERRITORIAL_INCOME_CATEGORY,
    makeExtraterritorialIncomeFactKey("software-license"),
    royaltyForm,
    `${STATED}: the 2003 license agreement and her 2025 royalty statement.`,
  ),
];
