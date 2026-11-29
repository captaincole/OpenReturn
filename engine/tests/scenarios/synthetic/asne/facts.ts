/*
 * A made-up single owner of a Norwegian mapping company (README.md): every
 * name and amount is invented. No input documents: no information return
 * reports a foreign disregarded entity, so its books give the answers. The
 * company's income is Asne's own income: her Schedule C states it in dollars
 * from the same books, and Form 8858 reports the entity.
 */

import {
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeForeignDisregardedEntityFactKey,
  makeForeignDisregardedEntityScheduleMFactKey,
  makeForeignFinancialAssetFactKey,
  OTHER_INCOME_KEYS,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type ForeignDisregardedEntityFactValue,
  type ForeignFinancialAssetFactValue,
  type IncomeStatementAmounts,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ASNE_USER_ID = "asne-synthetic";
export const ASNE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ASNE_USER_ID,
  taxYear: ASNE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ASNE = {
  firstName: "Asne",
  lastName: "Thorvik",
  ssn: "400-00-8858",
  street: "2214 Montana Vista Drive",
  city: "El Paso",
  state: "TX",
  zip: "79938",
};

export const ENTITY_SLUG = "nordlys-kartverk";
export const ENTITY_KEY = makeForeignDisregardedEntityFactKey(ENTITY_SLUG);
export const BUSINESS_KEY = makeBusinessFactKey(ENTITY_SLUG);

/*
 * The company's 2025 income statement in Norwegian kroner, kept under U.S.
 * GAAP. Each amount is a round number of dollars at the IRS 2025 average of
 * 10.392 kroner, except the income tax.
 */
const kroner: IncomeStatementAmounts = {
  grossReceipts: 1558800, // survey projects, $150,000
  costOfGoodsSold: 311760, // subcontracted survey crews, $30,000
  rentsRoyaltiesLicenseFees: 207840, // map data licenses, $20,000
  services: 103920, // GIS training courses, $10,000
  currencyGainLoss: -10392, // a euro receivable, -$1,000
  otherIncome: 5196, // an insurance recovery, $500
  deductions: 831360, // $80,000
  /* Norwegian corporate income tax 160,000, and Brazil's 4,195 reais withheld on the license fees, booked at 7,794 kroner. */
  incomeTaxExpense: 167794,
  otherAdjustments: 10392, // a 2024 invoice booked in 2025, $1,000
};

export const nordlys: ForeignDisregardedEntityFactValue = {
  owner: "taxpayer",
  unit: "disregarded_entity",
  nameAndAddress: "Nordlys Kartverk AS, Strandgaten 42, 5013 Bergen, Norway",
  ein: "98-0008858",
  referenceId: "NORDLYS2021",
  countryAndEntityType: "Norway; aksjeselskap (AS)",
  organizedOn: ["2021-05-10"],
  effectiveAsFdeOn: "2021-05-10",
  principalBusinessCountry: "NO",
  activityCode: "541370",
  activity: "Surveying and mapping services",
  functionalCurrency: "NOK",
  booksCustodian: "Ingrid Solberg, Regnskapshuset Vest AS, Bryggen 7, 5003 Bergen, Norway",
  taxOwner: { kind: "filer" },
  incomeStatement: { functionalCurrency: kroner, translation: "average_rate" },
  section987: {
    remittances: 415680,
    remittancesInRecipientCurrency: 40594,
    gainLossRecognized: 320,
    allRemittancesToDirectOwner: true,
    changedMethod: false,
  },
  balanceSheet: {
    beginning: { currentAssets: 30000, otherAssets: 12000, liabilities: 9000 },
    end: { currentAssets: 41500, otherAssets: 10500, liabilities: 11200 },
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
      {
        description: "Norwegian and Brazilian income tax expense",
        amount: 167794,
        kind: "net_addition",
      },
      { description: "2024 invoice booked in 2025", amount: 10392, kind: "net_subtraction" },
    ],
  },
  incomeTaxes: [
    {
      country: "NO",
      foreignTaxYearEnd: "2025-12-31",
      currency: "NOK",
      amount: 160000,
      category: "foreign_branch",
    },
    {
      country: "BR",
      foreignTaxYearEnd: "2025-12-31",
      currency: "BRL",
      amount: 4195,
      category: "foreign_branch",
    },
  ],
};

/*
 * The same business on Schedule C, in dollars: the company's receipts and
 * expenses at the average rate. The subcontracted crews are contract labor,
 * the currency loss an other expense; the Norwegian tax is not an expense.
 */
export const mappingBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Surveying and mapping services",
  code: "541370",
  name: "Nordlys Kartverk AS",
  ein: "98-0008858",
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 180000,
  otherIncome: 500,
  expenses: {
    advertising: 5000,
    contractLabor: 30000,
    insurance: 2000,
    legalAndProfessional: 4000,
    rentOtherProperty: 20000,
    supplies: 5000,
    travel: 3000,
    utilities: 1000,
    wages: 40000,
  },
  otherExpenses: [{ description: "Foreign currency loss (section 988)", amount: 1000 }],
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 15000,
};

/*
 * The company's bank account in Bergen. Its assets are Asne's for Form 8938
 * and FinCEN Form 114; at most 380,000 kroner, under Form 8938's thresholds.
 */
export const companyAccount: ForeignFinancialAssetFactValue = {
  part: "deposit_account",
  owner: "taxpayer",
  accountNumber: "3201.45.88580",
  maximumValue: 380000,
  yearEndValue: 320000,
  foreignCurrency: { code: "NOK" },
  institution: {
    name: "Sparebanken Fjordkyst",
    address: {
      street: "Torgallmenningen 3",
      city: "Bergen",
      postalCode: "5014",
      country: "Norway",
    },
  },
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 3500 }],
  ["2025-06", { date: "2025-06-16", amount: 3500 }],
  ["2025-09", { date: "2025-09-15", amount: 3500 }],
  ["2026-01", { date: "2026-01-15", amount: 3500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ASNE_USER_ID, taxYear: ASNE_TAX_YEAR, suffix, value });

const BOOKS = "Stated by Asne: Nordlys Kartverk AS's 2025 books (Regnskapshuset Vest AS).";

export const asneFacts: TaxFactRow[] = [
  idFact("name.first", ASNE.firstName),
  idFact("name.last", ASNE.lastName),
  idFact("ssn", ASNE.ssn),
  idFact("dob", "03/22/1979"),
  idFact("address.street", ASNE.street),
  idFact("address.city", ASNE.city),
  idFact("address.state", ASNE.state),
  idFact("address.zip", ASNE.zip),
  idFact("occupation", "Cartographer"),
  idFact("phone", "915-555-0158"),
  fact("foreign", ENTITY_KEY, nordlys, BOOKS),
  /* Schedule M (Form 8858): the company dealt only with Asne, its tax owner, and those dealings are disregarded. */
  fact(
    "foreign",
    makeForeignDisregardedEntityScheduleMFactKey(ENTITY_SLUG),
    { noTransactions: true },
    BOOKS,
  ),
  fact("self_employment", BUSINESS_KEY, mappingBusiness, BOOKS),
  fact(
    "foreign",
    makeForeignFinancialAssetFactKey("sparebanken-fjordkyst"),
    companyAccount,
    "Stated by Asne: the account's 2025 statements.",
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.otherItems,
    [
      {
        description: "Section 987 gain, Nordlys Kartverk AS (Form 8858 Schedule C-1)",
        amount: 320,
      },
    ],
    "Stated by Asne: her accountant's section 987 computation for the 2025 remittances.",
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
