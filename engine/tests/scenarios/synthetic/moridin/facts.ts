/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the corporation's Form 1118 amounts are
 * the corporation's own stated answers (form1118.ts).
 */

import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_H_KEY,
  makeForm1118CategoryFactKey,
  makeForm1118ScheduleKFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { FILER, GENERAL, GENERAL_CARRYOVER, GLOBAL_INTANGIBLE, SCHEDULE_H } from "./form1118.js";

export const MORIDIN_USER_ID = "moridin-integration";
export const MORIDIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MORIDIN_USER_ID,
  taxYear: MORIDIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MORIDIN = {
  firstName: "Moridin",
  lastName: "Tavrenhal",
  ssn: "400-00-1118",
  street: "2209 Mesquite Flats Rd",
  city: "Midland",
  state: "TX",
  zip: "79705",
};

const address = {
  line1: MORIDIN.street,
  city: MORIDIN.city,
  state: MORIDIN.state,
  zip: MORIDIN.zip,
};

/* W-2 from the corporation he works for: the return's only income of his own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Shayol Ridge Instruments Inc",
  employerEin: "00-0001118",
  employerAddress: {
    line1: "4400 Caprock Industrial Pkwy",
    city: "Midland",
    state: "TX",
    zip: "79706",
  },
  employee: { firstName: MORIDIN.firstName, lastName: MORIDIN.lastName, ssn: MORIDIN.ssn, address },
  box1: 185000,
  box2: 32000,
  box3: 176100,
  box4: 10918,
  box5: 185000,
  box6: 2683,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MORIDIN_USER_ID, taxYear: MORIDIN_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";

export const moridinFacts: TaxFactRow[] = [
  idFact("name.first", MORIDIN.firstName),
  idFact("name.last", MORIDIN.lastName),
  idFact("ssn", MORIDIN.ssn),
  idFact("dob", "07/22/1974"),
  idFact("address.street", MORIDIN.street),
  idFact("address.city", MORIDIN.city),
  idFact("address.state", MORIDIN.state),
  idFact("address.zip", MORIDIN.zip),
  idFact("occupation", "Corporate Tax Director"),
  idFact("phone", "432-555-0118"),
  fact("wages", makeW2FactKey("shayol-ridge"), w2, "W-2 from Shayol Ridge Instruments Inc."),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  fact("foreign", makeForm1118CategoryFactKey("general"), GENERAL, `${BOOKS}: general category.`),
  fact(
    "foreign",
    makeForm1118ScheduleKFactKey("general"),
    GENERAL_CARRYOVER,
    "Verbal, 2026-11-29: the corporation's 2024 Schedule K (Form 1118), general category.",
  ),
  fact(
    "foreign",
    makeForm1118CategoryFactKey("gilti"),
    GLOBAL_INTANGIBLE,
    `${BOOKS}: section 951A category.`,
  ),
  fact("foreign", FORM_1118_SCHEDULE_H_KEY, SCHEDULE_H, `${BOOKS}: apportionment of deductions.`),
];
