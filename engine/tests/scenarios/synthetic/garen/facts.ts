/*
 * A made-up naturalized citizen who gave up U.S. citizenship in 2025 (README.md):
 * every name and amount is invented. No input documents: the W-2 is the boxes
 * as the document would print them, and the Form 8854 answers are stated.
 */

import {
  EXPATRIATION_BALANCE_SHEET_KEY,
  EXPATRIATION_EXCEPTED_ITEMS_KEY,
  EXPATRIATION_GENERAL_KEY,
  EXPATRIATION_TESTS_KEY,
  makeExpatriationPropertyFactKey,
  makeW2FactKey,
  type ExpatriationBalanceSheetValue,
  type ExpatriationExceptedItemsValue,
  type ExpatriationGeneralValue,
  type ExpatriationPropertyValue,
  type ExpatriationTestsValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GAREN_USER_ID = "garen-integration";
export const GAREN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GAREN_USER_ID,
  taxYear: GAREN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const GAREN = {
  firstName: "Garen",
  lastName: "Vasquelle",
  ssn: "400-00-8854",
  street: "2207 Windsor Road",
  city: "Austin",
  state: "TX",
  zip: "78703",
};

const address = { line1: GAREN.street, city: GAREN.city, state: GAREN.state, zip: GAREN.zip };

// Garen's W-2 from Lakeway Systems (made up), for January 1 to October 14.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Lakeway Systems Inc",
  employerEin: "00-0008854",
  employerAddress: { line1: "900 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: { firstName: GAREN.firstName, lastName: GAREN.lastName, ssn: GAREN.ssn, address },
  box1: 410000,
  box2: 98000,
  box3: 176100,
  box4: 10918.2,
  box5: 410000,
  box6: 5945,
};

// Part I: a naturalized citizen, born in New Zealand, who renounced on October 15, 2025.
export const garenGeneral: ExpatriationGeneralValue = {
  status: "citizen",
  expatriationDate: "2025-10-15",
  mailingAddress: [
    "c/o Harbourline Pte Ltd, 8 Marina View #21-04, Singapore 018960",
    "Tel. +65 5550 1854",
  ],
  foreignResidenceAddress: ["22 Rata Street, Lower Hutt", "Wellington 5010, New Zealand"],
  taxResidenceCountry: "Singapore",
  citizenships: [
    { country: "New Zealand", date: "1979-04-11" },
    { country: "United States", date: "2011-06-14" },
  ],
  becameCitizenBy: "naturalization",
  lawfulPermanentResidentDate: "2004-09-01",
};

// Section A: the 5 years' tax average is exactly $206,000; the net worth makes him covered.
const tests: ExpatriationTestsValue = {
  taxLiabilities: [214300, 198750, 221400, 205900, 189650],
  significantAssetChanges: false,
  dualCitizenAtBirth: false,
  minorWithTenYearsOrLess: false,
  certifiesCompliance: true,
};

// Section B, on October 15, 2025, in U.S. dollars.
const balanceSheet: ExpatriationBalanceSheetValue = {
  assets: {
    cash: { fmv: 185000, basis: 185000 },
    usMarketableStock: { fmv: 1450000, basis: 310000 },
    foreignMarketableStock: { fmv: 380000, basis: 455000 },
    usNonmarketableStock: { fmv: 60000, basis: 25000 },
    foreignNonmarketableStock: { fmv: 240000, basis: 120000 },
    pensions: { fmv: 420000, basis: 35000 },
    deferredCompensation: { fmv: 95000, basis: 12000 },
    partnershipInterests: { fmv: 130000, basis: 90000 },
    assetsHeldInTrust: { fmv: 75000, basis: 60000 },
    trustBeneficialInterests: { fmv: 110000 },
    usIntangibles: { fmv: 40000, basis: 8000 },
    foreignIntangibles: { fmv: 15000, basis: 4000 },
    loansToUsPersons: { fmv: 50000, basis: 50000 },
    loansToForeignPersons: { fmv: 20000, basis: 20000 },
    usRealProperty: { fmv: 720000, basis: 402000 },
    foreignRealProperty: { fmv: 515000, basis: 260000 },
    usBusinessProperty: { fmv: 30000, basis: 18000 },
    foreignBusinessProperty: { fmv: 12000, basis: 9000 },
    otherAssets: { fmv: 85000, basis: 40000 },
  },
  controlledForeignStock: { fmv: 150000, basis: 70000 },
  controlledForeignCompany: {
    nameAndAddress: "Tasman Ridge Ltd, 41 Victoria Street, Wellington 6011, New Zealand",
    ein: "None",
  },
  installmentObligations: 25000,
  mortgages: 410000,
  otherLiabilities: 18000,
};

// Section C line 1: a U.S. 401(k) (eligible), a Roth IRA, and a family trust with a ruling.
const exceptedItems: ExpatriationExceptedItemsValue = {
  eligibleDeferredCompensation: true,
  ineligibleDeferredCompensation: false,
  specifiedTaxDeferredAccount: true,
  nongrantorTrustBeneficiary: true,
  electsTrustValueTreatment: true,
};

// Section C line 2: the property deemed sold on October 14, 2025.
const properties: Array<[string, ExpatriationPropertyValue]> = [
  [
    "lakeway-stock",
    {
      description: "1,200 sh Lakeway Systems Inc",
      fmv: 1450000,
      basis: 310000,
      reportedOn: "form_8949",
    },
  ],
  [
    "kauri-shares",
    {
      description: "Kauri Holdings Ltd shares",
      fmv: 380000,
      basis: 455000,
      reportedOn: "form_8949",
    },
  ],
  [
    "rainey-condo",
    {
      description: "Rental condo, 88 Rainey St, Austin TX",
      fmv: 720000,
      basis: 402000,
      reportedOn: "form_4797",
    },
  ],
  [
    "rata-apartment",
    {
      description: "Apartment, 22 Rata St, Lower Hutt",
      fmv: 515000,
      basis: 260000,
      fmvWhenFirstResident: 300000,
      reportedOn: "form_8949",
    },
  ],
  [
    "fieldwork-copyright",
    {
      description: "Copyright, Fieldwork software",
      fmv: 40000,
      basis: 8000,
      fmvWhenFirstResident: 20000,
      electsSection877AH2: true,
      reportedOn: "form_8949",
    },
  ],
  [
    "tasman-painting",
    { description: "Oil painting, Tasman Bay", fmv: 85000, basis: 40000, reportedOn: "form_8949" },
  ],
  [
    "barton-creek-lp",
    {
      description: "Barton Creek Partners LP interest",
      fmv: 130000,
      basis: 90000,
      reportedOn: "form_8949",
    },
  ],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GAREN_USER_ID, taxYear: GAREN_TAX_YEAR, suffix, value });

export const garenFacts: TaxFactRow[] = [
  idFact("name.first", GAREN.firstName),
  idFact("name.last", GAREN.lastName),
  idFact("ssn", GAREN.ssn),
  idFact("dob", "04/11/1979"),
  idFact("address.street", GAREN.street),
  idFact("address.city", GAREN.city),
  idFact("address.state", GAREN.state),
  idFact("address.zip", GAREN.zip),
  idFact("occupation", "Software architect"),
  idFact("phone", "512-555-0154"),
  fact("wages", makeW2FactKey("lakeway-systems"), w2, "W-2 from Lakeway Systems Inc."),
  fact(
    "foreign",
    EXPATRIATION_GENERAL_KEY,
    garenGeneral,
    "Stated by Garen; his certificate of loss of nationality.",
  ),
  fact("foreign", EXPATRIATION_TESTS_KEY, tests, "Stated by Garen from his 2020–2024 returns."),
  fact(
    "foreign",
    EXPATRIATION_BALANCE_SHEET_KEY,
    balanceSheet,
    "Stated by Garen: good-faith values on October 15, 2025.",
  ),
  fact("foreign", EXPATRIATION_EXCEPTED_ITEMS_KEY, exceptedItems, "Stated by Garen."),
  ...properties.map(([slug, value]) =>
    fact(
      "foreign",
      makeExpatriationPropertyFactKey(slug),
      value,
      "Stated by Garen: FMV on October 14, 2025.",
    ),
  ),
];
