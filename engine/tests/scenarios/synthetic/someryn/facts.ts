/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the corporation's Form 1118 and
 * Schedule L amounts are the corporation's own stated answers (scheduleL.ts).
 */

import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_L_KEY,
  makeForm1118CategoryFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { CORPORATION, FILER, GENERAL, SCHEDULE_L } from "./scheduleL.js";

export const SOMERYN_USER_ID = "someryn-integration";
export const SOMERYN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SOMERYN_USER_ID,
  taxYear: SOMERYN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SOMERYN = {
  firstName: "Someryn",
  lastName: "Vashendre",
  ssn: "400-00-2118",
  street: "1817 Bluebonnet Ridge Dr",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const address = {
  line1: SOMERYN.street,
  city: SOMERYN.city,
  state: SOMERYN.state,
  zip: SOMERYN.zip,
};

/* W-2 from the corporation she works for: the return's only income of her own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: CORPORATION.name,
  employerEin: CORPORATION.ein,
  employerAddress: {
    line1: "9100 Tremalking Logistics Pkwy",
    city: "Austin",
    state: "TX",
    zip: "78744",
  },
  employee: { firstName: SOMERYN.firstName, lastName: SOMERYN.lastName, ssn: SOMERYN.ssn, address },
  box1: 168000,
  box2: 27500,
  box3: 168000,
  box4: 10416,
  box5: 168000,
  box6: 2436,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SOMERYN_USER_ID, taxYear: SOMERYN_TAX_YEAR, suffix, value });

const BOOKS = "Verbal, 2026-11-29: the corporation's tax workpapers";

export const somerynFacts: TaxFactRow[] = [
  idFact("name.first", SOMERYN.firstName),
  idFact("name.last", SOMERYN.lastName),
  idFact("ssn", SOMERYN.ssn),
  idFact("dob", "03/09/1981"),
  idFact("address.street", SOMERYN.street),
  idFact("address.city", SOMERYN.city),
  idFact("address.state", SOMERYN.state),
  idFact("address.zip", SOMERYN.zip),
  idFact("occupation", "International Tax Manager"),
  idFact("phone", "512-555-0218"),
  fact("wages", makeW2FactKey("tremalking"), w2, `W-2 from ${CORPORATION.name}.`),
  fact("foreign", FORM_1118_FILER_KEY, FILER, `${BOOKS}: Form 1120 taxable income and tax.`),
  fact("foreign", makeForm1118CategoryFactKey("general"), GENERAL, `${BOOKS}: general category.`),
  fact(
    "foreign",
    FORM_1118_SCHEDULE_L_KEY,
    SCHEDULE_L,
    `${BOOKS}: 2025 changes to the 2023 and 2024 foreign taxes, the earlier returns and the contested taxes.`,
  ),
];
