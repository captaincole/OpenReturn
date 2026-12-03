/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the facts are the boxes as the W-2 and the
 * 1099-DIV would print them, and the boycott report, the method and the
 * factor amounts are her stated answers.
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  makeDividendFactKey,
  makeW2FactKey,
  type BoycottOperation,
  type BoycottOperationAmounts,
  type BoycottTable,
  type DividendFactValue,
  type InternationalBoycottFactorValue,
  type InternationalBoycottReportValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const SYLVASE_USER_ID = "sylvase-synthetic";
export const SYLVASE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const SYLVASE = {
  firstName: "Sylvase",
  lastName: "Ardenhall",
  ssn: "400-00-7135",
  street: "4417 Live Oak Bend",
  city: "Austin",
  state: "TX",
  zip: "78731",
};

const address = {
  line1: SYLVASE.street,
  city: SYLVASE.city,
  state: SYLVASE.state,
  zip: SYLVASE.zip,
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SYLVASE_USER_ID,
  taxYear: SYLVASE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pecan Ridge Industrial Exports Inc",
  employerEin: "00-0007135",
  employerAddress: { line1: "800 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: { firstName: SYLVASE.firstName, lastName: SYLVASE.lastName, ssn: SYLVASE.ssn, address },
  box1: 212000,
  box2: 41800,
  box3: 176100,
  box4: 10918.2,
  box5: 212000,
  box6: 3074,
};

/* A mutual fund (a RIC) with foreign tax under $300: the election applies, no Form 1116. */
const fundDividends: DividendFactValue = {
  payerName: "Bluebonnet World Equity Fund",
  payerTin: "00-0017135",
  box1a: 6240,
  box1b: 5100,
  box7: 187.45,
};

const ACTIVITY = { activityCode: "423800", activityDescription: "Industrial machinery wholesale" };
const FREIGHT = {
  activityCode: "488510",
  activityDescription: "Freight transportation arrangement",
};

/* One operation and its Schedule A amounts, side by side; the report and the factor fact take their halves. */
interface Operation {
  id: string;
  table: BoycottTable;
  country: string;
  partnership?: boolean;
  amounts: Omit<BoycottOperationAmounts, "operationId">;
}

const op = (
  id: string,
  table: BoycottTable,
  country: string,
  purchases: number,
  sales: number,
  payroll: number,
  partnership = false,
): Operation => ({ id, table, country, partnership, amounts: { purchases, sales, payroll } });

/* The boycott of Israel: fifteen operations with amounts (rows a to o) and one she rebutted. */
const ISRAEL_OPERATIONS: Operation[] = [
  op("own-sa-machinery", "listed_israel", "Saudi Arabia", 0, 184250.4, 22400),
  op("own-sa-service", "listed_israel", "Saudi Arabia", 12500, 46800, 8900),
  op("own-kw-parts", "listed_israel", "Kuwait", 8240.75, 61300, 0),
  op("own-qa-sales", "listed_israel", "Qatar", 0, 39750, 4100),
  op("own-ae-distribution", "listed_israel", "United Arab Emirates", 15600, 72480.6, 11250),
  op("own-ae-service", "listed_israel", "United Arab Emirates", 0, 18900, 3600),
  op("own-iq-contract", "listed_israel", "Iraq", 0, 27350, 6480),
  op("own-lb-supply", "listed_israel", "Lebanon", 4875, 9420, 0),
  op("own-ly-equipment", "listed_israel", "Libya", 0, 14600, 0),
  op("own-ye-relief", "listed_israel", "Yemen", 0, 5980, 1250),
  op("ptr-sa-freight", "listed_israel", "Saudi Arabia", 3210, 25640, 7820.5, true),
  op("ptr-kw-freight", "listed_israel", "Kuwait", 1980, 16450, 5300, true),
  op("ptr-qa-freight", "listed_israel", "Qatar", 0, 11275, 2960, true),
  op("own-om-lease", "nonlisted_israel", "Oman", 2400, 19800, 0),
  op("own-bh-sales", "nonlisted_israel", "Bahrain", 1150, 8760, 1900),
  {
    id: "own-ae-training",
    table: "listed_israel",
    country: "United Arab Emirates",
    amounts: { rebutted: true },
  },
];

/* Another boycott, of Armenia: one operation in Azerbaijan (Form 5713 line 10). */
const OTHER_OPERATIONS: Operation[] = [
  op("own-az-sales", "other_boycott", "Azerbaijan", 6300, 28940, 3750),
];

const reportOperation = (operation: Operation): BoycottOperation => ({
  id: operation.id,
  table: operation.table,
  country: operation.country,
  person: "taxpayer",
  ...(operation.partnership ? { entityId: "caprock", ...FREIGHT } : ACTIVITY),
});

/* The boycott report (Form 5713): her own operations and those of a partnership she is a partner in. */
export const sylvaseReport: InternationalBoycottReportValue = {
  serviceCenter: "e-file",
  ownsIcDiscStock: false,
  controlsCorporation: false,
  entities: [
    {
      id: "caprock",
      kind: "partnership",
      name: "Caprock Gulf Freight Partners LP",
      identifyingNumber: "00-0027135",
    },
  ],
  operations: [...ISRAEL_OPERATIONS, ...OTHER_OPERATIONS].map(reportOperation),
  requests: [
    {
      country: "Saudi Arabia",
      person: "taxpayer",
      ...ACTIVITY,
      code: "01",
      requests: 2,
      agreements: 1,
    },
    {
      country: "Azerbaijan",
      person: "taxpayer",
      ...ACTIVITY,
      code: "02",
      requests: 1,
      agreements: 1,
    },
  ],
};

const amountsOf = (operation: Operation): BoycottOperationAmounts => ({
  operationId: operation.id,
  ...operation.amounts,
});

/* Schedule A (Form 5713): one schedule per boycott, and her purchases, sales and payroll abroad (line 2). */
export const sylvaseFactor: InternationalBoycottFactorValue = {
  schedules: [
    { boycottedCountry: "Israel", operations: ISRAEL_OPERATIONS.map(amountsOf) },
    { boycottedCountry: "Armenia", operations: OTHER_OPERATIONS.map(amountsOf) },
  ],
  foreignPurchases: 412600,
  foreignSales: 2145380.25,
  foreignPayroll: 386200,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SYLVASE_USER_ID, taxYear: SYLVASE_TAX_YEAR, suffix, value });

export const sylvaseFacts: TaxFactRow[] = [
  idFact("name.first", SYLVASE.firstName),
  idFact("name.last", SYLVASE.lastName),
  idFact("ssn", SYLVASE.ssn),
  idFact("dob", "03/22/1976"),
  idFact("address.street", SYLVASE.street),
  idFact("address.city", SYLVASE.city),
  idFact("address.state", SYLVASE.state),
  idFact("address.zip", SYLVASE.zip),
  idFact("occupation", "Regional export manager"),
  idFact("phone", "512-555-0186"),
  fact("wages", makeW2FactKey("pecan-ridge"), w2, "W-2 from Pecan Ridge Industrial Exports."),
  fact(
    "investment_income",
    makeDividendFactKey("bluebonnet-world"),
    fundDividends,
    "Form 1099-DIV from Bluebonnet World Equity Fund.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    sylvaseReport,
    "Stated by Sylvase: her operations, and those of Caprock Gulf Freight Partners, in or related to boycotting countries in 2025, and the boycott requests and agreements.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_METHOD_KEY,
    "boycott_factor",
    "Stated by Sylvase: she figures the loss of tax benefits with the international boycott factor (Schedule A).",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_FACTOR_KEY,
    sylvaseFactor,
    "Stated by Sylvase: purchases, sales and payroll by operation (her share for the partnership), and her totals abroad.",
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    "Verbal: all of the foreign tax on the payee statements is creditable (the common case).",
  ),
];
