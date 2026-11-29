/*
 * A made-up couple (README.md): every name and amount is invented. No input
 * documents: the W-2s are their boxes, and each controlled foreign
 * corporation's Schedule A amounts are Selucia's stated answers from the
 * corporation's Schedule I-1 (facts/kinds/cfcTestedItem.ts).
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

export const SELUCIA_USER_ID = "selucia-integration";
export const SELUCIA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SELUCIA_USER_ID,
  taxYear: SELUCIA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SELUCIA = {
  taxpayer: { firstName: "Selucia", lastName: "Marrowind", ssn: "400-00-8992" },
  spouse: { firstName: "Davram", lastName: "Marrowind", ssn: "400-00-8993" },
  street: "992 Heron Quay",
  city: "Houston",
  state: "TX",
  zip: "77002",
};

const address = {
  line1: SELUCIA.street,
  city: SELUCIA.city,
  state: SELUCIA.state,
  zip: SELUCIA.zip,
};

/* Selucia's W-2 from the U.S. holding company she runs. */
const seluciaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Marrowind Holdings Inc",
  employerEin: "00-0089920",
  employerAddress: { line1: "1 Bayou Center", city: "Houston", state: "TX", zip: "77002" },
  employee: { ...SELUCIA.taxpayer, address },
  box1: 180000,
  box2: 32000,
  box3: 176100,
  box4: 10918.2,
  box5: 180000,
  box6: 2610,
};

/* Davram's W-2. */
const davramW2: W2FactValue = {
  owner: "spouse",
  employerName: "Gulf Coast Engineering LLC",
  employerEin: "00-0089929",
  employerAddress: { line1: "40 Allen Pkwy", city: "Houston", state: "TX", zip: "77019" },
  employee: { ...SELUCIA.spouse, address },
  box1: 60000,
  box2: 6500,
  box3: 60000,
  box4: 3720,
  box5: 60000,
  box6: 870,
};

type Cfc = [slug: string, value: CfcTestedItemValue];

/* Twelve CFCs: ten on page 1, two on the continuation sheet. Line 6 below 0 is a tested loss. */
const CFCS: Cfc[] = [
  [
    "harrowgate",
    {
      name: "Harrowgate BV",
      priorNames: ["Hargate BV"],
      ein: "00-0089921",
      testedIncomeOrLoss: 420000,
      proRataShare: 420000,
      proRataShareOfQbai: 1250000,
      proRataShareOfTestedInterestIncome: 8000,
      proRataShareOfTestedInterestExpense: 30000,
    },
  ],
  [
    "kestrel",
    {
      name: "Kestrel Marine Pte Ltd",
      referenceId: "SELM-CFC-02",
      testedIncomeOrLoss: 380500.4,
      proRataShare: 304400.32,
      proRataShareOfQbai: 900000,
      proRataShareOfTestedInterestExpense: 12500,
    },
  ],
  [
    "lindqvist",
    {
      name: "Lindqvist Tooling AB",
      referenceId: "SELM-CFC-03",
      testedIncomeOrLoss: -150000,
      proRataShare: 150000,
      proRataShareOfTestedLossQbai: 25000,
      proRataShareOfTestedInterestIncome: 6000,
    },
  ],
  [
    "oriel",
    {
      name: "Oriel Software Ltd",
      ein: "00-0089924",
      testedIncomeOrLoss: 615250,
      proRataShare: 307625,
      proRataShareOfQbai: 400000,
      proRataShareOfTestedInterestIncome: 2000,
      proRataShareOfTestedInterestExpense: 4000,
    },
  ],
  [
    "pemberton",
    {
      name: "Pemberton Agricola SA",
      referenceId: "SELM-CFC-05",
      testedIncomeOrLoss: -60000,
      proRataShare: 36000,
      proRataShareOfTestedLossQbai: 4800,
      proRataShareOfTestedInterestExpense: 1200,
    },
  ],
  [
    "quayside",
    {
      name: "Quayside Hoteles SL",
      referenceId: "SELM-CFC-06",
      testedIncomeOrLoss: 210000,
      proRataShare: 126000,
      proRataShareOfQbai: 2100000,
      proRataShareOfTestedInterestExpense: 45000,
    },
  ],
  [
    "rookwood",
    {
      name: "Rookwood Tessuti Srl",
      referenceId: "SELM-CFC-07",
      testedIncomeOrLoss: 95000,
      proRataShare: 95000,
      proRataShareOfQbai: 150000,
      proRataShareOfTestedInterestIncome: 1500,
    },
  ],
  [
    "saltmarsh",
    {
      name: "Saltmarsh Energi AS",
      referenceId: "SELM-CFC-08",
      testedIncomeOrLoss: -40000.8,
      proRataShare: 40000.8,
      proRataShareOfTestedLossQbai: 3000,
    },
  ],
  [
    "thistle",
    {
      name: "Thistle Pharma Ltd",
      referenceId: "SELM-CFC-09",
      testedIncomeOrLoss: 512000,
      proRataShare: 256000,
      proRataShareOfQbai: 600000,
      proRataShareOfTestedInterestIncome: 10000,
      proRataShareOfTestedInterestExpense: 22000,
    },
  ],
  [
    "umber",
    {
      name: "Umber Mining Pty Ltd",
      referenceId: "SELM-CFC-10",
      testedIncomeOrLoss: 88000,
      proRataShare: 70400,
      proRataShareOfQbai: 300000,
      proRataShareOfTestedInterestExpense: 5000,
    },
  ],
  [
    "vantage",
    {
      name: "Vantage Retail GmbH",
      referenceId: "SELM-CFC-11",
      testedIncomeOrLoss: 164000,
      proRataShare: 164000,
      proRataShareOfQbai: 200000,
      proRataShareOfTestedInterestIncome: 3000,
      proRataShareOfTestedInterestExpense: 9000,
    },
  ],
  [
    "wexford",
    {
      name: "Wexford Design Ltd",
      referenceId: "SELM-CFC-12",
      testedIncomeOrLoss: -25000,
      proRataShare: 25000,
      proRataShareOfTestedLossQbai: 2000,
      proRataShareOfTestedInterestIncome: 500,
    },
  ],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SELUCIA_USER_ID, taxYear: SELUCIA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const seluciaFacts: TaxFactRow[] = [
  idFact("name.first", SELUCIA.taxpayer.firstName),
  idFact("name.last", SELUCIA.taxpayer.lastName),
  idFact("ssn", SELUCIA.taxpayer.ssn),
  idFact("dob", "06/21/1974"),
  idFact("address.street", SELUCIA.street),
  idFact("address.city", SELUCIA.city),
  idFact("address.state", SELUCIA.state),
  idFact("address.zip", SELUCIA.zip),
  idFact("occupation", "Company executive"),
  idFact("phone", "713-555-0899"),
  fact("identity", SPOUSE_KEYS.firstName, SELUCIA.spouse.firstName, VERBAL),
  fact("identity", SPOUSE_KEYS.lastName, SELUCIA.spouse.lastName, VERBAL),
  fact("identity", SPOUSE_KEYS.occupation, "Civil engineer", VERBAL),
  fact("identity", SPOUSE_KEYS.ssn, SELUCIA.spouse.ssn, VERBAL),
  fact("identity", SPOUSE_KEYS.dob, "02/11/1973", VERBAL),
  fact("wages", makeW2FactKey("marrowind-holdings"), seluciaW2, "W-2 from Marrowind Holdings Inc."),
  fact(
    "wages",
    makeW2FactKey("gulf-coast-engineering"),
    davramW2,
    "W-2 from Gulf Coast Engineering LLC (Davram's).",
  ),
  ...CFCS.map(([slug, value]) =>
    fact(
      "foreign",
      makeCfcTestedItemFactKey(slug),
      value,
      `${VERBAL}: Schedule I-1 (Form 5471) of ${value.name} for its 2025 year, and Selucia's share of each line.`,
    ),
  ),
];
