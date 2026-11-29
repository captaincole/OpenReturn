/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers he states about the foreign corporation and its stock
 * (Form 5471 and Schedule O have no input document of their own).
 */

import {
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleOFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { RIBEIRA, RIBEIRA_SCHEDULE_O, TALLANVOR } from "./corporation.js";

export const TALLANVOR_USER_ID = "tallanvor-integration";
export const TALLANVOR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TALLANVOR_USER_ID,
  taxYear: TALLANVOR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const address = {
  line1: TALLANVOR.street,
  city: TALLANVOR.city,
  state: TALLANVOR.state,
  zip: TALLANVOR.zip,
};

// His W-2 from a Tampa architecture firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfstream Design Partners LLC",
  employerEin: "00-0006046",
  employerAddress: { line1: "500 North Ashley Drive", city: "Tampa", state: "FL", zip: "33602" },
  employee: {
    firstName: TALLANVOR.firstName,
    lastName: TALLANVOR.lastName,
    ssn: TALLANVOR.ssn,
    address,
  },
  box1: 148000,
  box2: 24600,
  box3: 148000,
  box4: 9176,
  box5: 148000,
  box6: 2146,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TALLANVOR_USER_ID, taxYear: TALLANVOR_TAX_YEAR, suffix, value });

const RIBEIRA_SLUG = "ribeira-azulejaria";

export const tallanvorFacts: TaxFactRow[] = [
  idFact("name.first", TALLANVOR.firstName),
  idFact("name.last", TALLANVOR.lastName),
  idFact("ssn", TALLANVOR.ssn),
  idFact("dob", "02/17/1979"),
  idFact("address.street", TALLANVOR.street),
  idFact("address.city", TALLANVOR.city),
  idFact("address.state", TALLANVOR.state),
  idFact("address.zip", TALLANVOR.zip),
  idFact("occupation", "Architect"),
  idFact("phone", "813-555-0162"),
  fact("wages", makeW2FactKey("gulfstream-design"), w2, "W-2 from Gulfstream Design Partners."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(RIBEIRA_SLUG),
    RIBEIRA,
    "Stated by Tallanvor from Ribeira Azulejaria Lda's 2025 accounts and his adviser's translation.",
  ),
  fact(
    "foreign",
    makeForeignCorporationScheduleOFactKey(RIBEIRA_SLUG),
    RIBEIRA_SCHEDULE_O,
    "Stated by Tallanvor from his share purchase agreements, the gift deed and the company's share register.",
  ),
];
