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
import {
  FILER,
  FOREIGN_BRANCH,
  GENERAL,
  PASSIVE,
  RESOURCED,
  SCHEDULE_J,
  SECTION_951A,
} from "./form1118.js";

export const MANDELAIN_USER_ID = "mandelain-integration";
export const MANDELAIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MANDELAIN_USER_ID,
  taxYear: MANDELAIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MANDELAIN = {
  firstName: "Mandelain",
  lastName: "Osterhale",
  ssn: "400-00-2118",
  street: "1817 Caprock Ridge Dr",
  city: "Lubbock",
  state: "TX",
  zip: "79416",
};

const address = {
  line1: MANDELAIN.street,
  city: MANDELAIN.city,
  state: MANDELAIN.state,
  zip: MANDELAIN.zip,
};

/* W-2 from the corporation she works for: the return's only income of her own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Corvane Basin Fabrication Inc",
  employerEin: "00-0002118",
  employerAddress: {
    line1: "6020 Plainsview Industrial Blvd",
    city: "Lubbock",
    state: "TX",
    zip: "79404",
  },
  employee: {
    firstName: MANDELAIN.firstName,
    lastName: MANDELAIN.lastName,
    ssn: MANDELAIN.ssn,
    address,
  },
  box1: 142_000,
  box2: 21_500,
  box3: 142_000,
  box4: 8_804,
  box5: 142_000,
  box6: 2_059,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MANDELAIN_USER_ID, taxYear: MANDELAIN_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";
const category = (slug: string, value: unknown, what: string) =>
  fact("foreign", makeForm1118CategoryFactKey(slug), value, `${BOOKS}: ${what}.`);

export const mandelainFacts: TaxFactRow[] = [
  idFact("name.first", MANDELAIN.firstName),
  idFact("name.last", MANDELAIN.lastName),
  idFact("ssn", MANDELAIN.ssn),
  idFact("dob", "03/14/1981"),
  idFact("address.street", MANDELAIN.street),
  idFact("address.city", MANDELAIN.city),
  idFact("address.state", MANDELAIN.state),
  idFact("address.zip", MANDELAIN.zip),
  idFact("occupation", "Tax Manager"),
  idFact("phone", "806-555-0211"),
  fact("wages", makeW2FactKey("corvane-basin"), w2, "W-2 from Corvane Basin Fabrication Inc."),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  category("gilti", SECTION_951A, "section 951A category"),
  category("branch", FOREIGN_BRANCH, "foreign branch category"),
  category("passive", PASSIVE, "passive category"),
  category("general", GENERAL, "general category"),
  category("italy-treaty", RESOURCED, "general income resourced by the treaty with Italy"),
  fact(
    "foreign",
    FORM_1118_SCHEDULE_J_KEY,
    SCHEDULE_J,
    `${BOOKS}: the 2024 Schedule J ending balances and the 2025 account changes.`,
  ),
];
