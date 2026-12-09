/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the facts are the boxes as the W-2 would
 * print them, and her stated answers (the foreign tax, the boycott report, the
 * method, the Schedule A (Form 5713) amounts and the Schedule C line 3a shares).
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  PRIOR_YEAR_KEYS,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type InternationalBoycottFactorValue,
  type InternationalBoycottReportValue,
  type InternationalBoycottTaxEffectValue,
  type StatedForeignTaxValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FALION_USER_ID = "falion-synthetic";
export const FALION_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const FALION = {
  firstName: "Falion",
  lastName: "Teskar",
  ssn: "400-00-5714",
  street: "4415 Westheimer Pines Lane",
  city: "Houston",
  state: "TX",
  zip: "77027",
};

const address = { line1: FALION.street, city: FALION.city, state: FALION.state, zip: FALION.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FALION_USER_ID,
  taxYear: FALION_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* W-2: box 1 holds the wages of the Hamburg assignment too (the stated German tax below). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Bayou Crest Drilling Supply Co",
  employerEin: "00-0005714",
  employerAddress: { line1: "1200 Smith Street", city: "Houston", state: "TX", zip: "77002" },
  employee: { firstName: FALION.firstName, lastName: FALION.lastName, ssn: FALION.ssn, address },
  box1: 172000,
  box2: 31800,
  box3: 172000,
  box4: 10664,
  box5: 172000,
  box6: 2494,
};

/* German income tax on the wages of a three-month Hamburg assignment (general category). */
const germanTax: StatedForeignTaxValue = {
  payer: "Bayou Crest Drilling Supply Co (Hamburg assignment)",
  country: "Germany",
  category: "general",
  incomeKind: "other",
  description: "Wages",
  grossIncome: 40000,
  foreignTaxPaid: 6400,
  foreignTaxInForeignCurrency: 5660,
  datePaid: "Various",
};

/*
 * The boycott report. Her controlled foreign corporation sells drilling parts
 * in Qatar and Kuwait; it got requests in Qatar and agreed to one. It had no
 * income in 2025, so her share of its earnings is 0. She owns no IC-DISC stock.
 */
export const falionReport: InternationalBoycottReportValue = {
  serviceCenter: "e-file",
  ownsIcDiscStock: false,
  controlsCorporation: false,
  cfcEarningsShare: 0,
  entities: [
    {
      id: "gulfstar",
      kind: "foreign_corporation",
      name: "Gulfstar Drilling Parts WLL",
      identifyingNumber: "98-0005714",
      controlledForeignCorporation: true,
    },
  ],
  operations: [
    {
      id: "gulfstar-qa-sales",
      table: "listed_israel",
      country: "Qatar",
      person: "taxpayer",
      entityId: "gulfstar",
      activityCode: "423800",
      activityDescription: "Drilling equipment wholesale",
    },
    {
      id: "gulfstar-kw-sales",
      table: "listed_israel",
      country: "Kuwait",
      person: "taxpayer",
      entityId: "gulfstar",
      activityCode: "423800",
      activityDescription: "Drilling equipment wholesale",
    },
  ],
  requests: [
    {
      country: "Qatar",
      person: "taxpayer",
      entityId: "gulfstar",
      activityCode: "423800",
      activityDescription: "Drilling equipment wholesale",
      code: "01",
      requests: 2,
      agreements: 1,
    },
  ],
};

/*
 * Schedule A (Form 5713): Gulfstar's purchases, sales and payroll in Qatar and
 * Kuwait (her share), and everything abroad. Line 1 is 21,250 and line 2d
 * 100,000, so the factor on line 3 is 0.2125.
 */
export const falionFactor: InternationalBoycottFactorValue = {
  schedules: [
    {
      boycottedCountry: "Israel",
      operations: [
        { operationId: "gulfstar-qa-sales", purchases: 2000, sales: 12000, payroll: 1250 },
        { operationId: "gulfstar-kw-sales", purchases: 0, sales: 6000, payroll: 0 },
      ],
    },
  ],
  foreignPurchases: 10000,
  foreignSales: 80000,
  foreignPayroll: 10000,
};

/*
 * Schedule C (Form 5713) line 3a: the CFC income shares are her Form 5471
 * figures, stated until that form has rules. Gulfstar had no income in 2025.
 */
export const falionTaxEffect: InternationalBoycottTaxEffectValue = {
  cfcTotalIncomeShare: 0,
  cfcIncludedIncomeShare: 0,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FALION_USER_ID, taxYear: FALION_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const falionFacts: TaxFactRow[] = [
  idFact("name.first", FALION.firstName),
  idFact("name.last", FALION.lastName),
  idFact("ssn", FALION.ssn),
  idFact("dob", "09/02/1981"),
  idFact("address.street", FALION.street),
  idFact("address.city", FALION.city),
  idFact("address.state", FALION.state),
  idFact("address.zip", FALION.zip),
  idFact("occupation", "Oilfield equipment sales manager"),
  idFact("phone", "713-555-0114"),
  fact("wages", makeW2FactKey("bayou-crest"), w2, "W-2 from Bayou Crest Drilling Supply."),
  fact(
    "foreign",
    makeStatedForeignTaxKey("hamburg-assignment-2025"),
    germanTax,
    `${VERBAL}: German wage tax statement for the Hamburg assignment.`,
  ),
  fact("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral, 0, `${VERBAL}: none.`),
  fact("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false, `${VERBAL}: none.`),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    `${VERBAL}: all of the foreign tax is creditable (the common case).`,
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    falionReport,
    "Stated by Falion: Gulfstar's operations, requests and agreement in 2025.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_METHOD_KEY,
    "boycott_factor",
    "Stated by Falion: she figures the loss of tax benefits with the international boycott factor (Schedule A).",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_FACTOR_KEY,
    falionFactor,
    "Stated by Falion: Gulfstar's purchases, sales and payroll by operation (her share), and her totals abroad.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
    falionTaxEffect,
    "Stated by Falion: her Form 5471 shares of Gulfstar's income.",
  ),
];
