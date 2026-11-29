/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 fact holds the boxes as the form would print them, and
 * the two reportable transactions are her own answers (transactions.ts).
 */

import {
  makeReportableTransactionFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { ANNUITY_WRAPPER, FEE_REFUND_PROGRAM } from "./transactions.js";

export const VASHA_USER_ID = "vasha-synthetic";
export const VASHA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: VASHA_USER_ID,
  taxYear: VASHA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const VASHA = {
  firstName: "Vasha",
  middleInitial: "K",
  lastName: "Merrowind",
  ssn: "400-00-8886",
  street: "6120 Talus Ridge Ct",
  apt: "Unit 3",
  city: "Reno",
  state: "NV",
  zip: "89511",
};

const address = { line1: VASHA.street, city: VASHA.city, state: VASHA.state, zip: VASHA.zip };

/* W-2 from a made-up software company: wages above the 2025 social security wage base. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Glasswing Systems Inc",
  employerEin: "00-0008886",
  employerAddress: { line1: "300 Kietzke Ln", city: "Reno", state: "NV", zip: "89502" },
  employee: { firstName: VASHA.firstName, lastName: VASHA.lastName, ssn: VASHA.ssn, address },
  box1: 185000,
  box2: 33500,
  box3: 176100,
  box4: 10918.2,
  box5: 185000,
  box6: 2682.5,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: VASHA_USER_ID, taxYear: VASHA_TAX_YEAR, suffix, value });

export const vashaFacts: TaxFactRow[] = [
  idFact("name.first", VASHA.firstName),
  idFact("name.middle_initial", VASHA.middleInitial),
  idFact("name.last", VASHA.lastName),
  idFact("ssn", VASHA.ssn),
  idFact("dob", "07/09/1984"),
  idFact("address.street", VASHA.street),
  idFact("address.apt", VASHA.apt),
  idFact("address.city", VASHA.city),
  idFact("address.state", VASHA.state),
  idFact("address.zip", VASHA.zip),
  idFact("occupation", "Software Architect"),
  idFact("phone", "775-555-0186"),
  fact("wages", makeW2FactKey("glasswing"), w2, "W-2 from Glasswing Systems Inc."),
  fact(
    "other",
    makeReportableTransactionFactKey("harrowgate-annuity"),
    ANNUITY_WRAPPER,
    `${VERBAL}: she took part in the Harrowgate arrangement in 2025 and discloses it on Form 8886.`,
  ),
  fact(
    "other",
    makeReportableTransactionFactKey("cindervale-leasing"),
    FEE_REFUND_PROGRAM,
    `${VERBAL}: she still takes part in the Cindervale programs and discloses them again.`,
  ),
];
