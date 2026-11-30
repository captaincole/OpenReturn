/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the corporation's Form 1118 and
 * Schedule K amounts are the corporation's own stated answers (form1118.ts).
 */

import {
  FORM_1118_FILER_KEY,
  makeForm1118CategoryFactKey,
  makeForm1118ScheduleKFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  FILER,
  FOREIGN_BRANCH,
  FOREIGN_BRANCH_CARRYOVER,
  GENERAL,
  GENERAL_CARRYOVER,
  PASSIVE,
  PASSIVE_CARRYOVER,
} from "./form1118.js";

export const SEVANNA_USER_ID = "sevanna-integration";
export const SEVANNA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SEVANNA_USER_ID,
  taxYear: SEVANNA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SEVANNA = {
  firstName: "Sevanna",
  lastName: "Duskmere",
  ssn: "400-00-4904",
  street: "1817 Basalt Ridge Ln",
  city: "Spokane",
  state: "WA",
  zip: "99208",
};

const address = {
  line1: SEVANNA.street,
  city: SEVANNA.city,
  state: SEVANNA.state,
  zip: SEVANNA.zip,
};

/* W-2 from the corporation she works for: the return's only income of her own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: FILER.name,
  employerEin: FILER.identifyingNumber,
  employerAddress: {
    line1: "900 Freightyard Way",
    city: "Spokane",
    state: "WA",
    zip: "99202",
  },
  employee: { firstName: SEVANNA.firstName, lastName: SEVANNA.lastName, ssn: SEVANNA.ssn, address },
  box1: 160000,
  box2: 28000,
  box3: 160000,
  box4: 9920,
  box5: 160000,
  box6: 2320,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SEVANNA_USER_ID, taxYear: SEVANNA_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";
const HISTORY =
  "Verbal, 2026-11-29: the corporation's 2024 Schedules K (Form 1118) and its adjustments since";

const category = (slug: string, value: unknown, what: string) =>
  fact("foreign", makeForm1118CategoryFactKey(slug), value, `${BOOKS}: ${what}.`);
const carryover = (slug: string, value: unknown, what: string) =>
  fact("foreign", makeForm1118ScheduleKFactKey(slug), value, `${HISTORY}: ${what}.`);

export const sevannaFacts: TaxFactRow[] = [
  idFact("name.first", SEVANNA.firstName),
  idFact("name.last", SEVANNA.lastName),
  idFact("ssn", SEVANNA.ssn),
  idFact("dob", "03/09/1981"),
  idFact("address.street", SEVANNA.street),
  idFact("address.city", SEVANNA.city),
  idFact("address.state", SEVANNA.state),
  idFact("address.zip", SEVANNA.zip),
  idFact("occupation", "Corporate Tax Manager"),
  idFact("phone", "509-555-0904"),
  fact("wages", makeW2FactKey("coldrock"), w2, `W-2 from ${FILER.name}.`),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  category("general", GENERAL, "general category"),
  category("branch", FOREIGN_BRANCH, "foreign branch category"),
  category("passive", PASSIVE, "passive category"),
  carryover("general", GENERAL_CARRYOVER, "general category"),
  carryover("branch", FOREIGN_BRANCH_CARRYOVER, "foreign branch category"),
  carryover("passive", PASSIVE_CARRYOVER, "passive category"),
];
