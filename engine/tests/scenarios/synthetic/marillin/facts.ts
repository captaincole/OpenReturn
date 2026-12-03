/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the facts are the boxes as the W-2 would
 * print them, and his stated answers (the foreign tax, the boycott report, the
 * method and the Schedule B (Form 5713) amounts of each operation).
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  PRIOR_YEAR_KEYS,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type InternationalBoycottAttributedValue,
  type InternationalBoycottReportValue,
  type StatedForeignTaxValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MARILLIN_USER_ID = "marillin-synthetic";
export const MARILLIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const MARILLIN = {
  firstName: "Marillin",
  lastName: "Ostrava",
  ssn: "400-00-5715",
  street: "830 Desert Willow Way",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

const address = {
  line1: MARILLIN.street,
  city: MARILLIN.city,
  state: MARILLIN.state,
  zip: MARILLIN.zip,
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MARILLIN_USER_ID,
  taxYear: MARILLIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* W-2: box 1 holds the wages of the Iraq assignment too (the stated Iraqi tax below). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Silverpeak Water Systems Inc",
  employerEin: "00-0005715",
  employerAddress: {
    line1: "2500 Paseo Verde Parkway",
    city: "Henderson",
    state: "NV",
    zip: "89074",
  },
  employee: {
    firstName: MARILLIN.firstName,
    lastName: MARILLIN.lastName,
    ssn: MARILLIN.ssn,
    address,
  },
  box1: 138000,
  box2: 22900,
  box3: 138000,
  box4: 8556,
  box5: 138000,
  box6: 2001,
};

/* Iraqi income tax on the wages of a four-month assignment in Basra (general category). */
const iraqiTax: StatedForeignTaxValue = {
  payer: "Silverpeak Water Systems Inc (Basra assignment)",
  country: "Iraq",
  category: "general",
  incomeKind: "other",
  description: "Wages",
  grossIncome: 46000,
  foreignTaxPaid: 4200,
  foreignTaxInForeignCurrency: 5502000,
  datePaid: "Various",
};

/*
 * The boycott report. He works in Iraq himself, and his controlled foreign
 * corporation sells water pumps in Iraq; both agreed to a boycott clause. He
 * owns stock of an IC-DISC.
 */
export const marillinReport: InternationalBoycottReportValue = {
  serviceCenter: "e-file",
  ownsIcDiscStock: true,
  icDiscDeferralShare: 2210,
  controlsCorporation: false,
  cfcEarningsShare: 15200,
  entities: [
    {
      id: "tigris",
      kind: "foreign_corporation",
      name: "Tigris Pump Services LLC",
      identifyingNumber: "98-0005715",
      controlledForeignCorporation: true,
    },
  ],
  operations: [
    {
      id: "own-iq-service",
      table: "listed_israel",
      country: "Iraq",
      person: "taxpayer",
      activityCode: "541330",
      activityDescription: "Engineering services",
    },
    {
      id: "tigris-iq-sales",
      table: "listed_israel",
      country: "Iraq",
      person: "taxpayer",
      entityId: "tigris",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
    },
  ],
  requests: [
    {
      country: "Iraq",
      person: "taxpayer",
      activityCode: "541330",
      activityDescription: "Engineering services",
      code: "01",
      requests: 1,
      agreements: 1,
    },
    {
      country: "Iraq",
      person: "taxpayer",
      entityId: "tigris",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
      code: "02",
      requests: 1,
      agreements: 1,
    },
  ],
};

/*
 * Schedule B (Form 5713): the taxes and income of each boycott operation. His
 * Iraqi tax on the engineering work is $2,600 of the $4,200 (general
 * category); Tigris's boycott income is his $7,400 share; the IC-DISC's
 * taxable income from the pump sales is $5,000, less $397.60 of Schedule J
 * line 7, at his 25% share: $1,150.60.
 */
export const marillinAttributed: InternationalBoycottAttributedValue = {
  operations: [
    { operationId: "own-iq-service", boycottOperation: true, foreignTaxes: 2600 },
    {
      operationId: "tigris-iq-sales",
      boycottOperation: true,
      subpartFIncome: 7400,
      icDisc: { taxableIncome: 5000, scheduleJLine7Portion: 397.6, proRataShare: 0.25 },
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MARILLIN_USER_ID, taxYear: MARILLIN_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const marillinFacts: TaxFactRow[] = [
  idFact("name.first", MARILLIN.firstName),
  idFact("name.last", MARILLIN.lastName),
  idFact("ssn", MARILLIN.ssn),
  idFact("dob", "03/27/1977"),
  idFact("address.street", MARILLIN.street),
  idFact("address.city", MARILLIN.city),
  idFact("address.state", MARILLIN.state),
  idFact("address.zip", MARILLIN.zip),
  idFact("occupation", "Water treatment engineer"),
  idFact("phone", "702-555-0115"),
  fact("wages", makeW2FactKey("silverpeak"), w2, "W-2 from Silverpeak Water Systems."),
  fact(
    "foreign",
    makeStatedForeignTaxKey("basra-assignment-2025"),
    iraqiTax,
    `${VERBAL}: Iraqi income tax receipts for the Basra assignment.`,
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
    marillinReport,
    "Stated by Marillin: his and Tigris's operations, requests and agreements in 2025.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_METHOD_KEY,
    "specific_attribution",
    "Stated by Marillin: he specifically attributes taxes and income to the boycott operations (Schedule B).",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
    marillinAttributed,
    "Stated by Marillin: the foreign taxes and income of each boycott operation, from his records and the entities' statements.",
  ),
];
