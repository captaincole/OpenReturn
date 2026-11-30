/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the corporation's Form 1118 and
 * Schedule I amounts are the corporation's own stated answers (form1118.ts).
 */

import {
  FORM_1118_FILER_KEY,
  makeForm1118CategoryFactKey,
  makeForm1118ScheduleIFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { BRANCH, BRANCH_SCHEDULE_I, FILER, GENERAL, GENERAL_SCHEDULE_I } from "./form1118.js";

export const TIMOLAN_USER_ID = "timolan-integration";
export const TIMOLAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TIMOLAN_USER_ID,
  taxYear: TIMOLAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TIMOLAN = {
  firstName: "Timolan",
  lastName: "Varedhar",
  ssn: "400-00-1119",
  street: "817 Pumpjack Hollow Dr",
  city: "Odessa",
  state: "TX",
  zip: "79762",
};

const address = {
  line1: TIMOLAN.street,
  city: TIMOLAN.city,
  state: TIMOLAN.state,
  zip: TIMOLAN.zip,
};

/* W-2 from the corporation he works for: the return's only income of his own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: FILER.name,
  employerEin: FILER.identifyingNumber,
  employerAddress: {
    line1: "1500 Wellhead Plaza",
    city: "Odessa",
    state: "TX",
    zip: "79761",
  },
  employee: { firstName: TIMOLAN.firstName, lastName: TIMOLAN.lastName, ssn: TIMOLAN.ssn, address },
  box1: 195000,
  box2: 35000,
  box3: 176100,
  box4: 10918.2,
  box5: 195000,
  box6: 2827.5,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TIMOLAN_USER_ID, taxYear: TIMOLAN_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's 2025 tax workpapers";

export const timolanFacts: TaxFactRow[] = [
  idFact("name.first", TIMOLAN.firstName),
  idFact("name.last", TIMOLAN.lastName),
  idFact("ssn", TIMOLAN.ssn),
  idFact("dob", "03/14/1971"),
  idFact("address.street", TIMOLAN.street),
  idFact("address.city", TIMOLAN.city),
  idFact("address.state", TIMOLAN.state),
  idFact("address.zip", TIMOLAN.zip),
  idFact("occupation", "Corporate Tax Director"),
  idFact("phone", "432-555-0119"),
  fact("wages", makeW2FactKey("malkier-basin"), w2, `W-2 from ${FILER.name}.`),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  fact("foreign", makeForm1118CategoryFactKey("general"), GENERAL, `${BOOKS}: general category.`),
  fact("foreign", makeForm1118CategoryFactKey("branch"), BRANCH, `${BOOKS}: foreign branch.`),
  fact(
    "foreign",
    makeForm1118ScheduleIFactKey("general"),
    GENERAL_SCHEDULE_I,
    `${BOOKS}: oil and gas income and taxes, general category.`,
  ),
  fact(
    "foreign",
    makeForm1118ScheduleIFactKey("branch"),
    BRANCH_SCHEDULE_I,
    `${BOOKS}: oil and gas income and taxes, foreign branch category, and the carryover schedule.`,
  ),
];
