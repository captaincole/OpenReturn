/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the facts are the boxes as the W-2 would
 * print them, and his stated answers (the foreign tax, the boycott report and
 * the tax effect of the boycott, Schedule C (Form 5713)).
 */

import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  PRIOR_YEAR_KEYS,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type InternationalBoycottReportValue,
  type InternationalBoycottTaxEffectValue,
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
 * Schedule C (Form 5713): specifically attributable taxes and income. The
 * amounts are his Schedule B line o totals, stated until Schedule B has rules.
 */
export const marillinTaxEffect: InternationalBoycottTaxEffectValue = {
  method: "specifically_attributable",
  attributableForeignTaxes: { general: 2600 },
  attributableSubpartFIncome: 7400,
  attributableIcDiscIncome: 1150.6,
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
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    marillinReport,
    "Stated by Marillin: his and Tigris's operations, requests and agreements in 2025.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
    marillinTaxEffect,
    "Stated by Marillin: specific attribution; his Schedule B line o totals.",
  ),
];
