/*
 * A made-up single marine engineer in Florida who works part of the year in
 * the U.S. Virgin Islands (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the documents would print them,
 * and the answers Fain states for Form 8689.
 */

import {
  USVI_INCOME_ALLOCATION_KEY,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DividendFactValue,
  type InterestFactValue,
  type TraditionalIraFactValue,
  type UsviIncomeAllocationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FAIN_USER_ID = "fain-synthetic";
export const FAIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const STATED = "Stated by Fain, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FAIN_USER_ID,
  taxYear: FAIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const FAIN = {
  firstName: "Fain",
  lastName: "Kessaly",
  ssn: "400-00-8689",
  street: "2214 Bayshore Palms Court",
  city: "Tampa",
  state: "FL",
  zip: "33629",
};

const address = { line1: FAIN.street, city: FAIN.city, state: FAIN.state, zip: FAIN.zip };
const employee = { firstName: FAIN.firstName, lastName: FAIN.lastName, ssn: FAIN.ssn, address };

// Fain's W-2 from a Tampa design firm (made up): work done in Florida.
const tampaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfport Vessel Design LLC",
  employerEin: "00-0008689",
  employerAddress: { line1: "800 Channelside Drive", city: "Tampa", state: "FL", zip: "33602" },
  employee,
  box1: 52000,
  box2: 10000,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
  box13: { retirementPlan: false },
};

/*
 * Fain's Form W-2VI from a St. Thomas employer (made up): work done in the
 * USVI. Its box 2, the USVI income tax withheld ($1,900), is not a federal
 * payment (irs-8689-form-2025::sec::line-37::b01): it is on the Form 8689 fact.
 */
const stThomasW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Crown Bay Marine Services LLC",
  employerEin: "00-0008690",
  employerAddress: { line1: "12 Crown Bay Marina", city: "St. Thomas", state: "VI", zip: "00802" },
  employee,
  box1: 18000,
  box2: 0,
  box3: 18000,
  box4: 1116,
  box5: 18000,
  box6: 261,
  box13: { retirementPlan: false },
};

// A certificate of deposit at a USVI bank, closed early: box 2 is the penalty.
const usviInterest: InterestFactValue = {
  payerName: "Charlotte Amalie Savings Bank",
  payerTin: "00-0008691",
  box1: 1200,
  box2: 150,
};

// Dividends from a corporation organized in the USVI (made up); none qualified.
const usviDividends: DividendFactValue = {
  payerName: "Caribbean Ferry Holdings Inc",
  payerTin: "00-0008692",
  box1a: 800,
};

/* Fain's surveying business: $15,000 of its $24,000 net profit is for work in the USVI. */
const surveys: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Marine surveying",
  code: "541990",
  name: "Kessaly Marine Surveys",
  address: { street: FAIN.street, city: FAIN.city, state: FAIN.state, zip: FAIN.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 30000,
  expenses: { supplies: 2500, insurance: 1500, utilities: 2000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

// $5,000 to a traditional IRA for 2025; no plan at work.
const ira: TraditionalIraFactValue = { contributions: 5000 };

/*
 * The USVI parts, as Fain states them. Compensation: the W-2VI wages plus
 * 15/24 of the business's net earnings less half the self-employment tax
 * (18,000 + 12,793). Payments to the Virgin Islands Bureau of Internal Revenue:
 * the W-2VI box 2, one estimated payment, and $400 with the USVI extension.
 */
export const fainUsvi: UsviIncomeAllocationFactValue = {
  bonaFideResidentAllYear: false,
  paysBalanceWithReturn: true,
  wages: 18000,
  taxableInterest: 1200,
  ordinaryDividends: 800,
  business: 15000,
  earlyWithdrawalPenalty: 150,
  selfEmploymentIncome: 15000,
  compensation: 30793,
  incomeTaxWithheld: 1900,
  estimatedTaxPayments: 1000,
  extensionPayment: 400,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FAIN_USER_ID, taxYear: FAIN_TAX_YEAR, suffix, value });

export const fainFacts: TaxFactRow[] = [
  idFact("name.first", FAIN.firstName),
  idFact("name.last", FAIN.lastName),
  idFact("ssn", FAIN.ssn),
  idFact("dob", "05/09/1986"),
  idFact("address.street", FAIN.street),
  idFact("address.city", FAIN.city),
  idFact("address.state", FAIN.state),
  idFact("address.zip", FAIN.zip),
  idFact("occupation", "Marine engineer"),
  idFact("phone", "813-555-0186"),
  fact(
    "wages",
    makeW2FactKey("gulfport-vessel-design"),
    tampaW2,
    "W-2 from Gulfport Vessel Design.",
  ),
  fact(
    "wages",
    makeW2FactKey("crown-bay-marine"),
    stThomasW2,
    "Form W-2VI from Crown Bay Marine Services; box 2 (USVI tax) is on the Form 8689 fact.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("charlotte-amalie-savings"),
    usviInterest,
    "1099-INT from Charlotte Amalie Savings Bank.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("caribbean-ferry"),
    usviDividends,
    "1099-DIV from Caribbean Ferry Holdings.",
  ),
  fact("self_employment", makeBusinessFactKey("kessaly-surveys"), surveys, `${STATED}: books.`),
  fact("retirement", makeTraditionalIraFactKey("taxpayer"), ira, `${STATED}.`),
  fact("foreign", USVI_INCOME_ALLOCATION_KEY, fainUsvi, `${STATED}: USVI sources and payments.`),
];
