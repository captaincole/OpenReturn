/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers he states about the foreign corporation he owns in part,
 * from its books and its cost sharing records (Form 5471 and Schedule G-1
 * have no input document of their own).
 */

import {
  makeCostSharingFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { BRENNOCK, BRENNOCK_COST_SHARING, SAMMAEL } from "./corporation.js";

export const SAMMAEL_USER_ID = "sammael-integration";
export const SAMMAEL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SAMMAEL_USER_ID,
  taxYear: SAMMAEL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const address = {
  line1: SAMMAEL.street,
  city: SAMMAEL.city,
  state: SAMMAEL.state,
  zip: SAMMAEL.zip,
};

// His W-2 from the U.S. company, where he leads engineering (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Halvard Vision Systems Inc.",
  employerEin: "00-0075471",
  employerAddress: { line1: "500 108th Avenue NE", city: "Bellevue", state: "WA", zip: "98004" },
  employee: {
    firstName: SAMMAEL.firstName,
    lastName: SAMMAEL.lastName,
    ssn: SAMMAEL.ssn,
    address,
  },
  box1: 195000,
  box2: 37000,
  box3: 176100,
  box4: 10918.2,
  box5: 195000,
  box6: 2827.5,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SAMMAEL_USER_ID, taxYear: SAMMAEL_TAX_YEAR, suffix, value });

const BRENNOCK_SLUG = "brennock-vision-labs";

export const sammaelFacts: TaxFactRow[] = [
  idFact("name.first", SAMMAEL.firstName),
  idFact("name.last", SAMMAEL.lastName),
  idFact("ssn", SAMMAEL.ssn),
  idFact("dob", "02/17/1984"),
  idFact("address.street", SAMMAEL.street),
  idFact("address.city", SAMMAEL.city),
  idFact("address.state", SAMMAEL.state),
  idFact("address.zip", SAMMAEL.zip),
  idFact("occupation", "Software engineer"),
  idFact("phone", "425-555-0182"),
  fact("wages", makeW2FactKey("halvard-vision-systems"), w2, "W-2 from Halvard Vision Systems."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(BRENNOCK_SLUG),
    BRENNOCK,
    "Stated by Sammael from Brennock Vision Labs Limited's 2025 accounts and share register.",
  ),
  fact(
    "foreign",
    makeCostSharingFactKey(BRENNOCK_SLUG),
    BRENNOCK_COST_SHARING,
    "Stated by Sammael from Brennock's 2025 cost sharing records for its two arrangements.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(BRENNOCK_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Sammael: no PTEP distributions from Brennock Vision Labs Limited in 2025.",
  ),
];
