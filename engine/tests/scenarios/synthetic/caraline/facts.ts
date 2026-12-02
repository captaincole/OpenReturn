/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as they would read, her business's
 * books and her answers about Schedule SE.
 */

import {
  SELF_EMPLOYMENT_TAX_KEYS,
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CARALINE_USER_ID = "caraline-synthetic";
export const CARALINE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const VERBAL = "Stated by Caraline, 2026-12-01";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CARALINE_USER_ID,
  taxYear: CARALINE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CARALINE = {
  firstName: "Caraline",
  lastName: "Wendmoor",
  ssn: "400-00-4361",
  street: "915 Mesquite Bend Road",
  city: "Lubbock",
  state: "TX",
  zip: "79416",
};

const address = {
  line1: CARALINE.street,
  city: CARALINE.city,
  state: CARALINE.state,
  zip: CARALINE.zip,
};

/*
 * W-2 from her congregation (made up): her salary as its minister. A minister's
 * wages carry no social security or Medicare tax (boxes 3 to 6 empty), and her
 * approved Form 4361 exempts them from SE tax, so they stay off Schedule SE.
 */
const congregationW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Caprock Valley Fellowship",
  employerEin: "00-0043611",
  employerAddress: { line1: "2200 Quaker Avenue", city: "Lubbock", state: "TX", zip: "79410" },
  employee: {
    firstName: CARALINE.firstName,
    lastName: CARALINE.lastName,
    ssn: CARALINE.ssn,
    address,
  },
  box1: 31500,
  box2: 1800,
};

/* Her piano tuning business (Schedule C): $9,000 of receipts, a small profit. */
const pianoTuning: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Piano tuning and repair",
  code: "811490",
  name: "Wendmoor Piano Service",
  address: {
    street: CARALINE.street,
    city: CARALINE.city,
    state: CARALINE.state,
    zip: CARALINE.zip,
  },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 9000,
  expenses: { supplies: 2350, repairs: 1800, insurance: 950, utilities: 1500 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const KEYS = SELF_EMPLOYMENT_TAX_KEYS;

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CARALINE_USER_ID, taxYear: CARALINE_TAX_YEAR, suffix, value });

export const caralineFacts: TaxFactRow[] = [
  idFact("name.first", CARALINE.firstName),
  idFact("name.last", CARALINE.lastName),
  idFact("ssn", CARALINE.ssn),
  idFact("dob", "04/22/1979"),
  idFact("address.street", CARALINE.street),
  idFact("address.city", CARALINE.city),
  idFact("address.state", CARALINE.state),
  idFact("address.zip", CARALINE.zip),
  idFact("occupation", "Minister"),
  idFact("phone", "806-555-0143"),
  fact(
    "wages",
    makeW2FactKey("caprock-valley-fellowship"),
    congregationW2,
    "W-2 from Caprock Valley Fellowship.",
  ),
  fact(
    "self_employment",
    makeBusinessFactKey("wendmoor-piano-service"),
    pianoTuning,
    `${VERBAL}: the piano business's books.`,
  ),
  fact("self_employment", KEYS.form4361Approved, true, `${VERBAL}: IRS-approved Form 4361 (2019).`),
  fact(
    "self_employment",
    KEYS.form4361ExemptBusinesses,
    [],
    `${VERBAL}: the piano business is not ministry work.`,
  ),
  fact(
    "self_employment",
    KEYS.nonfarmOptionalMethod,
    true,
    `${VERBAL}: elects the nonfarm optional method.`,
  ),
  fact(
    "self_employment",
    KEYS.regularlySelfEmployed,
    true,
    `${VERBAL}: net earnings over $400 in 2023 and 2024.`,
  ),
  fact(
    "self_employment",
    KEYS.nonfarmOptionalPriorYears,
    2,
    `${VERBAL}: used the nonfarm optional method for 2022 and 2024.`,
  ),
];
