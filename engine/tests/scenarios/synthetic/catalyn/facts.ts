/*
 * A made-up single owner of a Canadian design studio (README.md): every name
 * and amount is invented. No input documents: no information return reports
 * a foreign disregarded entity or its transactions, so its books give the
 * answers. The studio's income is Catalyn's own income: her Schedule C states
 * it in dollars from the same books, Form 8858 reports the studio, and
 * Schedule M (Form 8858) reports its dealings with her U.S. company.
 */

import {
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeForeignDisregardedEntityFactKey,
  makeForeignDisregardedEntityScheduleMFactKey,
  makeForeignFinancialAssetFactKey,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type ForeignDisregardedEntityFactValue,
  type ForeignDisregardedEntityScheduleMValue,
  type ForeignFinancialAssetFactValue,
  type IncomeStatementAmounts,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CATALYN_USER_ID = "catalyn-synthetic";
export const CATALYN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CATALYN_USER_ID,
  taxYear: CATALYN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CATALYN = {
  firstName: "Catalyn",
  lastName: "Ferrisdale",
  ssn: "400-00-8859",
  street: "1180 Lakeridge Shores Court",
  city: "Reno",
  state: "NV",
  zip: "89519",
};

export const ENTITY_SLUG = "ferrisdale-studio";
export const ENTITY_KEY = makeForeignDisregardedEntityFactKey(ENTITY_SLUG);
export const SCHEDULE_M_KEY = makeForeignDisregardedEntityScheduleMFactKey(ENTITY_SLUG);
export const BUSINESS_KEY = makeBusinessFactKey(ENTITY_SLUG);

/*
 * The studio's 2025 income statement in Canadian dollars, kept under U.S.
 * GAAP. Each amount is a round number of U.S. dollars at the IRS 2025 average
 * of 1.398, except the other income.
 */
const canadianDollars: IncomeStatementAmounts = {
  rentsRoyaltiesLicenseFees: 55920, // pattern licenses, $40,000
  services: 447360, // design work, $320,000
  interest: 2796, // on the loan to Marwood Clay Works, $2,000
  otherIncome: 8098, // commissions 4,200, guarantee fee 1,398, sample fees 2,500: $5,792.56
  deductions: 252898, // $180,899.86
  incomeTaxExpense: 41940, // Nova Scotia and federal corporate tax, $30,000
};

export const ferrisdaleStudio: ForeignDisregardedEntityFactValue = {
  owner: "taxpayer",
  unit: "disregarded_entity",
  nameAndAddress: "Ferrisdale Studio ULC, 2040 Barrington Street, Halifax NS B3J 1P2, Canada",
  ein: "98-0008859",
  referenceId: "FERRISDALE2019",
  countryAndEntityType: "Canada; Nova Scotia unlimited company (ULC)",
  organizedOn: ["2019-03-04"],
  effectiveAsFdeOn: "2019-03-04",
  principalBusinessCountry: "CA",
  activityCode: "541490",
  activity: "Ceramic tableware design",
  functionalCurrency: "CAD",
  booksCustodian: "Moira Lacasse CPA, 1505 Hollis Street, Halifax NS B3J 1V4, Canada",
  taxOwner: { kind: "filer" },
  incomeStatement: { functionalCurrency: canadianDollars, translation: "average_rate" },
  section987: { changedMethod: false },
  balanceSheet: {
    beginning: { currentAssets: 40000, otherAssets: 10000, liabilities: 5000 },
    end: { currentAssets: 60000, otherAssets: 12000, liabilities: 8000 },
  },
  otherInformation: {
    ownsTrustInterest: false,
    ownsForeignPartnershipInterest: false,
    section901mTax: false,
    section909Tax: false,
    qualifiedBusinessUnit: true,
    topUpTax: { paid: false },
  },
  earnings: {
    booksInUsGaap: true,
    adjustments: [
      { description: "Canadian income tax expense", amount: 41940, kind: "net_addition" },
    ],
  },
  incomeTaxes: [
    {
      country: "CA",
      foreignTaxYearEnd: "2025-12-31",
      currency: "CAD",
      amount: 41940,
      category: "foreign_branch",
    },
  ],
};

/*
 * Schedule M: the studio's dealings in 2025 with Marwood Clay Works Inc., a
 * Nevada corporation Catalyn owns all of (column (c)), in Canadian dollars.
 */
export const ferrisdaleScheduleM: ForeignDisregardedEntityScheduleMValue = {
  columns: {
    c: {
      compensationReceived: 167760, // design work billed to Marwood, $120,000
      commissionsReceived: 4200, // Canadian orders arranged for Marwood, $3,004.29
      rentsRoyaltiesLicenseFeesReceived: 55920, // pattern licenses, $40,000
      interestReceived: 2796, // $2,000
      loanGuaranteeFeesReceived: 1398, // the studio guaranteed Marwood's credit line, $1,000
      otherReceived: 2500, // fees for test-firing samples, $1,788.27
      purchasesOfTangibleProperty: 3355, // three pottery wheels under $2,500 each, $2,399.86
      compensationPaid: 27960, // Marwood glaze technicians, $20,000
      commissionsPaid: 6990, // $5,000
      rentsRoyaltiesLicenseFeesPaid: 16776, // kiln time, $12,000
      interestPaid: 1398, // on a 60-day loan from Marwood, $1,000
      loanGuaranteeFeesPaid: 699, // Marwood guaranteed the studio's lease, $500
      largestAmountBorrowed: 41940, // $30,000
      largestAmountLoaned: 69900, // $50,000
    },
  },
};

/*
 * The same studio on Schedule C, in dollars at the average rate. The design
 * work and licenses are receipts; interest, commissions, the guarantee fee
 * and sample fees are other income. The Canadian tax is not an expense.
 */
export const designBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Ceramic tableware design",
  code: "541490",
  name: "Ferrisdale Studio ULC",
  ein: "98-0008859",
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 360000,
  otherIncome: 7793,
  expenses: {
    commissionsAndFees: 5000,
    contractLabor: 20000,
    otherInterest: 1000,
    office: 10000,
    rentVehiclesMachinery: 12000,
    rentOtherProperty: 30000,
    supplies: 2400,
    wages: 100000,
  },
  otherExpenses: [{ description: "Lease guarantee fee", amount: 500 }],
  specifiedService: false,
  w2WagesPaid: 100000,
  qualifiedPropertyUbia: 20000,
};

/* The studio's bank account in Halifax: under Form 8938's thresholds. */
export const studioAccount: ForeignFinancialAssetFactValue = {
  part: "deposit_account",
  owner: "taxpayer",
  accountNumber: "40215-0087733",
  maximumValue: 100000,
  yearEndValue: 60000,
  foreignCurrency: { code: "CAD" },
  institution: {
    name: "Harbourline Credit Union",
    address: {
      street: "1801 Hollis Street",
      city: "Halifax",
      postalCode: "B3J 3N4",
      country: "Canada",
    },
  },
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 10000 }],
  ["2025-06", { date: "2025-06-16", amount: 10000 }],
  ["2025-09", { date: "2025-09-15", amount: 10000 }],
  ["2026-01", { date: "2026-01-15", amount: 10000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CATALYN_USER_ID, taxYear: CATALYN_TAX_YEAR, suffix, value });

const BOOKS = "Stated by Catalyn: Ferrisdale Studio ULC's 2025 books (Moira Lacasse CPA).";

export const catalynFacts: TaxFactRow[] = [
  idFact("name.first", CATALYN.firstName),
  idFact("name.last", CATALYN.lastName),
  idFact("ssn", CATALYN.ssn),
  idFact("dob", "08/14/1981"),
  idFact("address.street", CATALYN.street),
  idFact("address.city", CATALYN.city),
  idFact("address.state", CATALYN.state),
  idFact("address.zip", CATALYN.zip),
  idFact("occupation", "Ceramic designer"),
  idFact("phone", "775-555-0142"),
  fact("foreign", ENTITY_KEY, ferrisdaleStudio, BOOKS),
  fact("foreign", SCHEDULE_M_KEY, ferrisdaleScheduleM, BOOKS),
  fact("self_employment", BUSINESS_KEY, designBusiness, BOOKS),
  fact(
    "foreign",
    makeForeignFinancialAssetFactKey("harbourline-credit-union"),
    studioAccount,
    "Stated by Catalyn: the account's 2025 statements.",
  ),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      "Verbal, 2026-11-29: Form 1040-ES payment.",
    ),
  ),
];
