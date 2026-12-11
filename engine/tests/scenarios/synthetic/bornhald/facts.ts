/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the two foreign corporations she controls,
 * from their books (Form 5471 and Schedule M have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationDistributionsFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationForm8990FactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeForeignCorporationTransactionsFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  BORNHALD,
  CASCADIA,
  CASCADIA_SCHEDULE_A_SHARES,
  CASCADIA_TESTED_INCOME,
  HONG_KONG,
  HONG_KONG_SCHEDULE_A_SHARES,
  HONG_KONG_TESTED_INCOME,
  NO_DISTRIBUTIONS,
} from "./corporations.js";
import { CASCADIA_TRANSACTIONS, HONG_KONG_TRANSACTIONS } from "./transactions.js";

export const BORNHALD_USER_ID = "bornhald-integration";
export const BORNHALD_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BORNHALD_USER_ID,
  taxYear: BORNHALD_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const address = {
  line1: BORNHALD.street,
  city: BORNHALD.city,
  state: BORNHALD.state,
  zip: BORNHALD.zip,
};

// Her W-2 from Ashcombe Marine Supply Inc., the Washington corporation she owns (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Ashcombe Marine Supply Inc.",
  employerEin: "00-0006038",
  employerAddress: { line1: "3300 Northup Way", city: "Bellevue", state: "WA", zip: "98004" },
  employee: {
    firstName: BORNHALD.firstName,
    lastName: BORNHALD.lastName,
    ssn: BORNHALD.ssn,
    address,
  },
  box1: 118000,
  box2: 19400,
  box3: 118000,
  box4: 7316,
  box5: 118000,
  box6: 1711,
};

export const CASCADIA_SLUG = "cascadia-rigging";
export const HONG_KONG_SLUG = "ashcombe-trading-hk";

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BORNHALD_USER_ID, taxYear: BORNHALD_TAX_YEAR, suffix, value });

export const bornhaldFacts: TaxFactRow[] = [
  idFact("name.first", BORNHALD.firstName),
  idFact("name.last", BORNHALD.lastName),
  idFact("ssn", BORNHALD.ssn),
  idFact("dob", "04/22/1979"),
  idFact("address.street", BORNHALD.street),
  idFact("address.city", BORNHALD.city),
  idFact("address.state", BORNHALD.state),
  idFact("address.zip", BORNHALD.zip),
  idFact("occupation", "Company president"),
  idFact("phone", "425-555-0163"),
  fact("wages", makeW2FactKey("ashcombe-marine-supply"), w2, "W-2 from Ashcombe Marine Supply."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(CASCADIA_SLUG),
    CASCADIA,
    "Stated by Bornhald from Cascadia Rigging Ltd.'s 2025 accounts and her accountant's translation.",
  ),
  // The CFC's own Form 8990 (law audit 8990-F4): a stand-alone CFC whose limit allows all of its interest.
  fact(
    "foreign",
    makeForeignCorporationForm8990FactKey(CASCADIA_SLUG),
    {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 12600, "6": 535400, "8": 12600, "11": 85000, "18": 18000, "23": 18000 },
    },
    "Stated by Bornhald from Cascadia Rigging Ltd.'s 2025 Form 8990, figured from its accounts, in Canadian dollars.",
  ),
  fact(
    "foreign",
    makeForeignCorporationTransactionsFactKey(CASCADIA_SLUG),
    CASCADIA_TRANSACTIONS,
    "Stated by Bornhald from Cascadia Rigging Ltd.'s 2025 related-party ledger.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey(HONG_KONG_SLUG),
    HONG_KONG,
    "Stated by Bornhald from Ashcombe Trading (Hong Kong) Limited's 2025 accounts.",
  ),
  // The CFC's own Form 8990 (law audit 8990-F4): a stand-alone CFC whose limit allows all of its interest.
  fact(
    "foreign",
    makeForeignCorporationForm8990FactKey(HONG_KONG_SLUG),
    {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 12876, "6": 136124, "8": 12876, "11": 9000 },
    },
    "Stated by Bornhald from Ashcombe Trading (Hong Kong) Limited's 2025 Form 8990, figured from its accounts, in U.S. dollars.",
  ),
  fact(
    "foreign",
    makeForeignCorporationTransactionsFactKey(HONG_KONG_SLUG),
    HONG_KONG_TRANSACTIONS,
    "Stated by Bornhald from Ashcombe Trading (Hong Kong) Limited's 2025 related-party ledger.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(CASCADIA_SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    CASCADIA_TESTED_INCOME,
    "Stated by Bornhald from Cascadia Rigging Ltd.'s 2025 accounts and her accountant's tested income computation.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(HONG_KONG_SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    HONG_KONG_TESTED_INCOME,
    "Stated by Bornhald from Ashcombe Trading (Hong Kong) Limited's 2025 accounts.",
  ),
  fact(
    "foreign",
    makeForeignCorporationDistributionsFactKey(CASCADIA_SLUG),
    NO_DISTRIBUTIONS,
    "Stated by Bornhald: Cascadia Rigging Ltd. made no distribution in 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationDistributionsFactKey(HONG_KONG_SLUG),
    NO_DISTRIBUTIONS,
    "Stated by Bornhald: Ashcombe Trading (Hong Kong) Limited made no distribution in 2025.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(CASCADIA_SLUG),
    CASCADIA_SCHEDULE_A_SHARES,
    "Stated by Bornhald from her accountant's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(HONG_KONG_SLUG),
    HONG_KONG_SCHEDULE_A_SHARES,
    "Stated by Bornhald from her accountant's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(CASCADIA_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Bornhald: no PTEP distributions from Cascadia Rigging Ltd. in 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(HONG_KONG_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Bornhald: no PTEP distributions from Ashcombe Trading (Hong Kong) Limited in 2025.",
  ),
];
