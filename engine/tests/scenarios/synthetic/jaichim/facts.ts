/*
 * A made-up taxpayer (README.md): every name and amount is invented. The two
 * Form 1099-Bs are made documents (generate-docs.ts renders them from the
 * objects below); the W-2 has no PDF; the straddles, the year-end positions,
 * the elections and the box D answer are stated answers.
 */

import {
  SECTION_1256_CARRYBACK_KEY,
  STRADDLE_ELECTIONS_KEY,
  makeSection1256ContractFactKey,
  makeSection1256StatementFactKey,
  makeStraddlePositionFactKey,
  makeW2FactKey,
  makeYearEndPositionFactKey,
  type Section1256StatementFactValue,
  type StraddlePositionFactValue,
  type W2FactValue,
  type YearEndPositionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JAICHIM_USER_ID = "jaichim-integration";
export const JAICHIM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JAICHIM_USER_ID,
  taxYear: JAICHIM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const JAICHIM = {
  firstName: "Jaichim",
  lastName: "Ostrel",
  ssn: "400-00-6782",
  street: "4810 Bayou Bend Lane",
  city: "Houston",
  state: "TX",
  zip: "77019",
};

const address = {
  line1: JAICHIM.street,
  city: JAICHIM.city,
  state: JAICHIM.state,
  zip: JAICHIM.zip,
};

// W-2 from Gulfport Marine Survey (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfport Marine Survey Inc",
  employerEin: "00-0006784",
  employerAddress: { line1: "1200 Ship Channel Road", city: "Houston", state: "TX", zip: "77029" },
  employee: { firstName: JAICHIM.firstName, lastName: JAICHIM.lastName, ssn: JAICHIM.ssn, address },
  box1: 88000,
  box2: 9800,
  box3: 88000,
  box4: 5456,
  box5: 88000,
  box6: 1276,
};

/*
 * 1099-B from Cedar Ridge Futures (made up): regulated futures, boxes 8–11 only.
 * Box 11 = box 8 − box 9 + box 10 = (15,600) − 1,200 + (2,900) = (19,700).
 * It includes the E-mini S&P 500 futures of the first line 10 row.
 */
export const cedarRidge: Section1256StatementFactValue = {
  brokerName: "Cedar Ridge Futures LLC",
  accountNumber: "CRF-80113",
  box8: -15600,
  box9: 1200,
  box10: -2900,
  box11: -19700,
};

/* 1099-B from Saltmarsh Clearing (made up): a realized gain, nothing open. */
export const saltmarsh: Section1256StatementFactValue = {
  brokerName: "Saltmarsh Clearing Corp",
  accountNumber: "SCC-2290",
  box8: 6250,
  box11: 6250,
};

const position = (value: StraddlePositionFactValue) => value;

/* Line 10, row 1: the section 1256 part of a mixed straddle (no election); its loss is in Cedar Ridge box 11. */
const eMiniShort = position({
  description: "2 E-mini S&P 500 futures, Mar 2026 (short)",
  dateEntered: "04/07/2025",
  dateClosed: "10/20/2025",
  grossSalesPrice: 48300,
  costOrBasis: 52700,
  unrecognizedGainOnOffsettingPositions: 3100,
  character: "section_1256",
});

/* Line 10, row 2: a stock position closed at a loss, held under a year. */
const brightwaterLong = position({
  description: "100 sh Brightwater Mining (long)",
  dateEntered: "05/12/2025",
  dateClosed: "11/03/2025",
  grossSalesPrice: 7800,
  costOrBasis: 9950,
  unrecognizedGainOnOffsettingPositions: 650,
  character: "short_term",
});

/* Line 12, row 1: a short gold forward closed at a gain. */
const goldForward = position({
  description: "Gold forward, Feb 2026 delivery (short)",
  dateEntered: "06/02/2025",
  dateClosed: "12/01/2025",
  grossSalesPrice: 12400,
  costOrBasis: 10100,
  character: "short_term",
});

/* Line 12, row 2: stock held more than a year before its straddle began. */
const halvardLong = position({
  description: "200 sh Halvard Steel (long)",
  dateEntered: "01/15/2023",
  dateClosed: "08/28/2025",
  grossSalesPrice: 18900,
  costOrBasis: 11600,
  character: "long_term",
});

const held = (value: YearEndPositionFactValue) => value;

/* Part III: positions held on December 31, 2025 with an unrecognized gain. */
const yearEnd = [
  [
    "tamsin-index",
    held({
      description: "400 sh Tamsin Index Fund (long)",
      dateAcquired: "04/07/2025",
      fairMarketValue: 21600,
      adjustedBasis: 18500,
    }),
  ],
  [
    "ostrander-rail",
    held({
      description: "150 sh Ostrander Rail (long)",
      dateAcquired: "05/12/2025",
      fairMarketValue: 9400,
      adjustedBasis: 8750,
    }),
  ],
  [
    "pellow-foods",
    held({
      description: "50 sh Pellow Foods (long)",
      dateAcquired: "09/22/2025",
      fairMarketValue: 4880,
      adjustedBasis: 4610,
    }),
  ],
] as const;

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JAICHIM_USER_ID, taxYear: JAICHIM_TAX_YEAR, suffix, value });

const stated = (key: string, value: unknown, note: string) =>
  fact("capital_gains", key, value, `Verbal, 2026-11-29: ${note}`);

export const jaichimFacts: TaxFactRow[] = [
  idFact("name.first", JAICHIM.firstName),
  idFact("name.last", JAICHIM.lastName),
  idFact("ssn", JAICHIM.ssn),
  idFact("dob", "02/19/1981"),
  idFact("address.street", JAICHIM.street),
  idFact("address.city", JAICHIM.city),
  idFact("address.state", JAICHIM.state),
  idFact("address.zip", JAICHIM.zip),
  idFact("occupation", "Marine surveyor"),
  idFact("phone", "713-555-0182"),
  fact("wages", makeW2FactKey("gulfport-marine"), w2, "W-2 from Gulfport Marine Survey."),
  fact(
    "capital_gains",
    makeSection1256StatementFactKey("cedar-ridge-futures"),
    cedarRidge,
    "Form 1099-B from Cedar Ridge Futures LLC, boxes 8–11 (docs/01-1099-b-cedar-ridge-futures.pdf).",
  ),
  fact(
    "capital_gains",
    makeSection1256StatementFactKey("saltmarsh-clearing"),
    saltmarsh,
    "Form 1099-B from Saltmarsh Clearing Corp, boxes 8 and 11 (docs/02-1099-b-saltmarsh-clearing.pdf).",
  ),
  stated(
    makeSection1256ContractFactKey("euro-fx-forward"),
    { description: "Euro FX forward, Harbor Bank (no 1099-B)", gainOrLoss: -2130 },
    "a foreign currency contract with no 1099-B, a $2,130 loss marked to market.",
  ),
  stated(
    makeStraddlePositionFactKey("e-mini-short"),
    eMiniShort,
    "the E-mini futures leg of a straddle.",
  ),
  stated(
    makeStraddlePositionFactKey("brightwater-long"),
    brightwaterLong,
    "a stock leg closed at a loss.",
  ),
  stated(
    makeStraddlePositionFactKey("gold-forward"),
    goldForward,
    "a gold forward leg closed at a gain.",
  ),
  stated(makeStraddlePositionFactKey("halvard-long"), halvardLong, "a stock leg held over a year."),
  ...yearEnd.map(([slug, value]) =>
    stated(makeYearEndPositionFactKey(slug), value, "a position held at year end."),
  ),
  stated(
    STRADDLE_ELECTIONS_KEY,
    { mixedStraddle: false, straddleByStraddle: false, mixedStraddleAccount: false },
    "no mixed straddle election of any kind.",
  ),
  stated(
    SECTION_1256_CARRYBACK_KEY,
    { elects: true, amount: 5000 },
    "carry $5,000 of the net section 1256 contracts loss back to 2022, figured with the 2022 to 2024 returns.",
  ),
];
