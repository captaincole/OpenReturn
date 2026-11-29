/*
 * A made-up couple (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and each controlled foreign corporation's
 * amounts are Ilyena's stated answers from the corporation's Schedule I-1
 * (facts/kinds/cfcTestedItem.ts).
 */

import {
  SPOUSE_KEYS,
  makeCfcTestedItemFactKey,
  makeW2FactKey,
  type CfcTestedItemValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CONAIL_USER_ID = "conail-synthetic";
export const CONAIL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CONAIL_USER_ID,
  taxYear: CONAIL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CONAIL = {
  taxpayer: { firstName: "Conail", lastName: "Dunmoor", ssn: "400-00-8996" },
  spouse: { firstName: "Ilyena", lastName: "Dunmoor", ssn: "400-00-8997" },
  street: "8992 Larkspur Terrace",
  city: "Seattle",
  state: "WA",
  zip: "98101",
};

const address = {
  line1: CONAIL.street,
  city: CONAIL.city,
  state: CONAIL.state,
  zip: CONAIL.zip,
};

/* Conail's W-2 from a Seattle software company. */
const conailW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pinecrest Cloud Systems Inc",
  employerEin: "00-0089960",
  employerAddress: { line1: "400 Pine St", city: "Seattle", state: "WA", zip: "98101" },
  employee: { ...CONAIL.taxpayer, address },
  box1: 190000,
  box2: 42000,
  box3: 176100,
  box4: 10918.2,
  box5: 190000,
  box6: 2755,
};

type Cfc = [slug: string, value: CfcTestedItemValue];

/* Three CFCs of Ilyena's: two with tested income, one with a tested loss. */
const CFCS: Cfc[] = [
  [
    "kestrel-logistics",
    {
      name: "Kestrel Logistics Pte Ltd",
      referenceId: "DUN-CFC-01",
      owner: "spouse",
      testedIncomeOrLoss: 900000,
      proRataShare: 540000,
      proRataShareOfQbai: 1200000,
      proRataShareOfTestedInterestIncome: 5000,
      proRataShareOfTestedInterestExpense: 30000,
    },
  ],
  [
    "lowmarsh",
    {
      name: "Lowmarsh Fabrication GmbH",
      ein: "00-0089961",
      owner: "spouse",
      testedIncomeOrLoss: 250000.4,
      proRataShare: 250000.4,
      proRataShareOfQbai: 300000,
      proRataShareOfTestedInterestIncome: 2500,
    },
  ],
  [
    "saltreach",
    {
      name: "Saltreach Mining SA",
      referenceId: "DUN-CFC-03",
      owner: "spouse",
      testedIncomeOrLoss: -120000,
      proRataShare: 60000,
      proRataShareOfTestedLossQbai: 8000,
      proRataShareOfTestedInterestExpense: 4000,
    },
  ],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CONAIL_USER_ID, taxYear: CONAIL_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const conailFacts: TaxFactRow[] = [
  idFact("name.first", CONAIL.taxpayer.firstName),
  idFact("name.last", CONAIL.taxpayer.lastName),
  idFact("ssn", CONAIL.taxpayer.ssn),
  idFact("dob", "04/09/1978"),
  idFact("address.street", CONAIL.street),
  idFact("address.city", CONAIL.city),
  idFact("address.state", CONAIL.state),
  idFact("address.zip", CONAIL.zip),
  idFact("occupation", "Software architect"),
  idFact("phone", "206-555-0899"),
  fact("identity", SPOUSE_KEYS.firstName, CONAIL.spouse.firstName, VERBAL),
  fact("identity", SPOUSE_KEYS.lastName, CONAIL.spouse.lastName, VERBAL),
  fact("identity", SPOUSE_KEYS.occupation, "Shipping investor", VERBAL),
  fact("identity", SPOUSE_KEYS.ssn, CONAIL.spouse.ssn, VERBAL),
  fact("identity", SPOUSE_KEYS.dob, "10/30/1980", VERBAL),
  fact(
    "wages",
    makeW2FactKey("pinecrest-cloud"),
    conailW2,
    "W-2 from Pinecrest Cloud Systems Inc.",
  ),
  ...CFCS.map(([slug, value]) =>
    fact(
      "foreign",
      makeCfcTestedItemFactKey(slug),
      value,
      `${VERBAL}: Schedule I-1 (Form 5471) of ${value.name} for its 2025 year, and Ilyena's share of each line.`,
    ),
  ),
];
