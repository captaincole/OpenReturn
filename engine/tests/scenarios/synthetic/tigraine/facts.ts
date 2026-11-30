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
import { FILER, GENERAL, PASSIVE, SCHEDULE_J } from "./form1118.js";

export const TIGRAINE_USER_ID = "tigraine-integration";
export const TIGRAINE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TIGRAINE_USER_ID,
  taxYear: TIGRAINE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TIGRAINE = {
  firstName: "Tigraine",
  lastName: "Ashcombe",
  ssn: "400-00-4118",
  street: "418 Bayshore Palm Ct",
  city: "Tampa",
  state: "FL",
  zip: "33606",
};

const address = {
  line1: TIGRAINE.street,
  city: TIGRAINE.city,
  state: TIGRAINE.state,
  zip: TIGRAINE.zip,
};

/* W-2 from the corporation she works for: the return's only income of her own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pellwick Instruments Inc",
  employerEin: "00-0004118",
  employerAddress: {
    line1: "9100 Harbor Gate Pkwy",
    city: "Tampa",
    state: "FL",
    zip: "33619",
  },
  employee: {
    firstName: TIGRAINE.firstName,
    lastName: TIGRAINE.lastName,
    ssn: TIGRAINE.ssn,
    address,
  },
  box1: 156_000,
  box2: 26_000,
  box3: 156_000,
  box4: 9_672,
  box5: 156_000,
  box6: 2_262,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TIGRAINE_USER_ID, taxYear: TIGRAINE_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";
const category = (slug: string, value: unknown, what: string) =>
  fact("foreign", makeForm1118CategoryFactKey(slug), value, `${BOOKS}: ${what}.`);

export const tigraineFacts: TaxFactRow[] = [
  idFact("name.first", TIGRAINE.firstName),
  idFact("name.last", TIGRAINE.lastName),
  idFact("ssn", TIGRAINE.ssn),
  idFact("dob", "06/21/1984"),
  idFact("address.street", TIGRAINE.street),
  idFact("address.city", TIGRAINE.city),
  idFact("address.state", TIGRAINE.state),
  idFact("address.zip", TIGRAINE.zip),
  idFact("occupation", "Finance Director"),
  idFact("phone", "813-555-0418"),
  fact("wages", makeW2FactKey("pellwick"), w2, "W-2 from Pellwick Instruments Inc."),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  category("general", GENERAL, "general category"),
  category("passive", PASSIVE, "passive category"),
  fact(
    "foreign",
    FORM_1118_SCHEDULE_J_KEY,
    SCHEDULE_J,
    `${BOOKS}: the 2024 Schedule J ending balances.`,
  ),
];
