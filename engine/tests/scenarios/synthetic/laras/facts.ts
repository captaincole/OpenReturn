/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the facts are the boxes as the W-2 and the
 * 1099-DIV would print them, and the boycott report is her stated answers.
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  makeDividendFactKey,
  makeW2FactKey,
  type DividendFactValue,
  type InternationalBoycottReportValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const LARAS_USER_ID = "laras-synthetic";
export const LARAS_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const LARAS = {
  firstName: "Laras",
  lastName: "Corrigan",
  ssn: "400-00-5713",
  street: "2208 Bayshore Palms Court",
  city: "Tampa",
  state: "FL",
  zip: "33629",
};

const address = { line1: LARAS.street, city: LARAS.city, state: LARAS.state, zip: LARAS.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LARAS_USER_ID,
  taxYear: LARAS_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfline Marine Supply Co",
  employerEin: "00-0005713",
  employerAddress: { line1: "910 Channelside Drive", city: "Tampa", state: "FL", zip: "33602" },
  employee: { firstName: LARAS.firstName, lastName: LARAS.lastName, ssn: LARAS.ssn, address },
  box1: 148000,
  box2: 24600,
  box3: 148000,
  box4: 9176,
  box5: 148000,
  box6: 2146,
};

/* A mutual fund (a RIC) with foreign tax under $300: the election applies, no Form 1116. */
const fundDividends: DividendFactValue = {
  payerName: "Tidewater International Equity Fund",
  payerTin: "00-0015713",
  box1a: 1420,
  box1b: 1100,
  box7: 42.3,
};

/*
 * The boycott report. A foreign corporation she controls (a CFC), a
 * partnership she is a partner in, and her grantor trust have the operations;
 * the requests came to the corporation and the partnership.
 */
export const larasReport: InternationalBoycottReportValue = {
  serviceCenter: "e-file",
  ownsIcDiscStock: true,
  icDiscDeferralShare: 2750.4,
  controlsCorporation: true,
  controlledCorporationCooperated: true,
  cfcEarningsShare: 18412.6,
  entities: [
    {
      id: "harborlight",
      kind: "foreign_corporation",
      name: "Harborlight Trading Ltd",
      identifyingNumber: "98-0005713",
      controlledForeignCorporation: true,
    },
    {
      id: "dunmore",
      kind: "partnership",
      name: "Dunmore Logistics Partners LP",
      identifyingNumber: "00-0025713",
    },
    { id: "corrigan-trust", kind: "trust", name: "Corrigan Family Grantor Trust" },
  ],
  operations: [
    {
      id: "harborlight-sa-sales",
      table: "listed_israel",
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
    },
    {
      id: "harborlight-sa-service",
      table: "listed_israel",
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
    },
    {
      id: "harborlight-qa-sales",
      table: "listed_israel",
      country: "Qatar",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
    },
    {
      id: "dunmore-kw-freight",
      table: "listed_israel",
      country: "Kuwait",
      person: "taxpayer",
      entityId: "dunmore",
      activityCode: "488510",
      activityDescription: "Freight transportation arrangement",
    },
    {
      id: "trust-om-lease",
      table: "nonlisted_israel",
      country: "Oman",
      person: "taxpayer",
      entityId: "corrigan-trust",
      activityCode: "531120",
      activityDescription: "Lessor of nonresidential buildings",
    },
    {
      id: "harborlight-az-sales",
      table: "other_boycott",
      country: "Azerbaijan",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
    },
  ],
  requests: [
    {
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
      code: "01",
      requests: 3,
      agreements: 1,
    },
    {
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
      code: "05",
      requests: 2,
      agreements: 0,
    },
    {
      country: "Kuwait",
      person: "taxpayer",
      entityId: "dunmore",
      activityCode: "488510",
      activityDescription: "Freight transportation arrangement",
      code: "02",
      requests: 1,
      agreements: 0,
    },
    {
      country: "Qatar",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
      code: "01",
      requests: 1,
      agreements: 0,
    },
    {
      country: "Qatar",
      person: "taxpayer",
      entityId: "harborlight",
      activityCode: "423800",
      activityDescription: "Marine machinery wholesale",
      code: "01",
      requests: 0,
      agreements: 1,
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LARAS_USER_ID, taxYear: LARAS_TAX_YEAR, suffix, value });

export const larasFacts: TaxFactRow[] = [
  idFact("name.first", LARAS.firstName),
  idFact("name.last", LARAS.lastName),
  idFact("ssn", LARAS.ssn),
  idFact("dob", "06/14/1979"),
  idFact("address.street", LARAS.street),
  idFact("address.city", LARAS.city),
  idFact("address.state", LARAS.state),
  idFact("address.zip", LARAS.zip),
  idFact("occupation", "Export sales director"),
  idFact("phone", "813-555-0157"),
  fact("wages", makeW2FactKey("gulfline"), w2, "W-2 from Gulfline Marine Supply."),
  fact(
    "investment_income",
    makeDividendFactKey("tidewater-intl"),
    fundDividends,
    "Form 1099-DIV from Tidewater International Equity Fund.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    larasReport,
    "Stated by Laras: the operations, requests and agreements of Harborlight, Dunmore and her trust in 2025.",
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    "Verbal: all of the foreign tax on the payee statements is creditable (the common case).",
  ),
];
