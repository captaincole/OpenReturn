/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the corporation's Form 1118 and
 * Schedule J amounts are the corporation's own stated answers (form1118.ts).
 */

import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_J_KEY,
  makeForm1118CategoryFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { FILER, FOREIGN_BRANCH, PASSIVE, SCHEDULE_J } from "./form1118.js";

export const NARISHMA_USER_ID = "narishma-integration";
export const NARISHMA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NARISHMA_USER_ID,
  taxYear: NARISHMA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NARISHMA = {
  firstName: "Narishma",
  lastName: "Velcourt",
  ssn: "400-00-3118",
  street: "2240 Desert Lark Ave",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

const address = {
  line1: NARISHMA.street,
  city: NARISHMA.city,
  state: NARISHMA.state,
  zip: NARISHMA.zip,
};

/* W-2 from the corporation he works for: the return's only income of his own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Halvenrook Optics Inc",
  employerEin: "00-0003118",
  employerAddress: {
    line1: "715 Sunridge Commerce Way",
    city: "Henderson",
    state: "NV",
    zip: "89074",
  },
  employee: {
    firstName: NARISHMA.firstName,
    lastName: NARISHMA.lastName,
    ssn: NARISHMA.ssn,
    address,
  },
  box1: 128_000,
  box2: 18_900,
  box3: 128_000,
  box4: 7_936,
  box5: 128_000,
  box6: 1_856,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NARISHMA_USER_ID, taxYear: NARISHMA_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";
const category = (slug: string, value: unknown, what: string) =>
  fact("foreign", makeForm1118CategoryFactKey(slug), value, `${BOOKS}: ${what}.`);

export const narishmaFacts: TaxFactRow[] = [
  idFact("name.first", NARISHMA.firstName),
  idFact("name.last", NARISHMA.lastName),
  idFact("ssn", NARISHMA.ssn),
  idFact("dob", "09/02/1979"),
  idFact("address.street", NARISHMA.street),
  idFact("address.city", NARISHMA.city),
  idFact("address.state", NARISHMA.state),
  idFact("address.zip", NARISHMA.zip),
  idFact("occupation", "Controller"),
  idFact("phone", "702-555-0318"),
  fact("wages", makeW2FactKey("halvenrook"), w2, "W-2 from Halvenrook Optics Inc."),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  category("branch", FOREIGN_BRANCH, "foreign branch category"),
  category("passive", PASSIVE, "passive category"),
  fact(
    "foreign",
    FORM_1118_SCHEDULE_J_KEY,
    SCHEDULE_J,
    `${BOOKS}: the 2024 Schedule J ending balances.`,
  ),
];
