/*
 * A made-up single filer (README.md): every name, EIN and amount is invented.
 * No input documents: the facts are the boxes as the documents would print
 * them, and the answers Larelle states from each fund's statement and from
 * her 2024 Form 8997.
 */

import {
  makeQofInvestmentFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  qofPeriodStartKeyOf,
  qofYearEndGainKeyOf,
  type QofGainAmounts,
  type QofInvestmentFactValue,
  type QofPeriodStarts,
  type TradeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const LARELLE_USER_ID = "larelle-integration";
export const LARELLE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const MADE_UP = "synthetic (made up for this scenario)";
const STATED = "Stated by Larelle from the fund's statement, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LARELLE_USER_ID,
  taxYear: LARELLE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const LARELLE = {
  firstName: "Larelle",
  lastName: "Quenneville",
  ssn: "400-00-8997",
  street: "2209 Cottonwood Draw",
  city: "Abilene",
  state: "TX",
  zip: "79605",
};

const address = {
  line1: LARELLE.street,
  city: LARELLE.city,
  state: LARELLE.state,
  zip: LARELLE.zip,
};

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Callahan Divide Surveying LLC",
  employerEin: "00-0008997",
  employerAddress: { line1: "410 Pine Street", city: "Abilene", state: "TX", zip: "79601" },
  employee: { firstName: LARELLE.firstName, lastName: LARELLE.lastName, ssn: LARELLE.ssn, address },
  box1: 60000,
  box2: 6500,
  box3: 60000,
  box4: 3720,
  box5: 60000,
  box6: 870,
};

// The two 1099-B sales whose gains she invested in new funds (Part II).
const longTermSale: TradeFactValue = {
  tradeId: "mesa-long",
  description: "400 sh Caprock Rail Holdings",
  dateAcquired: "04/09/2016",
  dateSold: "02/10/2025",
  proceeds: 85000,
  costBasis: 35000,
};

const shortTermSale: TradeFactValue = {
  tradeId: "mesa-short",
  description: "150 sh Brazos Valley Cement",
  dateAcquired: "06/18/2024",
  dateSold: "03/03/2025",
  proceeds: 32000,
  costBasis: 12000,
};

type Investment = [
  slug: string,
  value: QofInvestmentFactValue,
  yearEnd?: QofGainAmounts,
  periodStart?: QofPeriodStarts,
];

/* The first day of each 180-day period: the dates of the two Mesa Brokerage sales. */
const LONG_SALE_DAY = "2025-02-10";
const SHORT_SALE_DAY = "2025-03-03";

/* Made before 2025 (Part I). Each start amount is her 2024 Form 8997 Part IV. */
const EARLIER: Investment[] = [
  [
    "red-fork",
    {
      qofEin: "00-0899701",
      dateAcquired: "2019-05-14",
      description: "200 shares",
      deferredGain: { shortTerm: 8000 },
      events: [
        {
          date: "2025-03-14",
          description: "Fund ceased to be a QOF",
          includedGain: { shortTerm: 8000 },
        },
      ],
      heldAtYearEnd: false,
    },
  ],
  [
    "salt-flat",
    {
      qofEin: "00-0899702",
      dateAcquired: "2018-05-21",
      description: "20% interest",
      deferredGain: { longTerm: 60000 },
      events: [
        {
          date: "2025-06-02",
          description: "Gift of 25% interest",
          includedGain: { longTerm: 12750 },
          basisAdjustment: { holdingPeriod: "7_year", amount: { longTerm: 2250 } },
          disposition: { form1099BReceived: false },
        },
      ],
      heldAtYearEnd: true,
    },
    { longTerm: 45000 },
  ],
  [
    "double-mountain",
    {
      qofEin: "00-0899703",
      dateAcquired: "2019-11-18",
      description: "15% interest",
      deferredGain: { longTerm: 40000 },
      events: [
        {
          date: "2025-09-30",
          description: "Distribution of $5,000",
          includedGain: { longTerm: 5000 },
        },
      ],
      heldAtYearEnd: true,
    },
    { longTerm: 35000 },
  ],
  [
    "clear-fork",
    {
      qofEin: "00-0899704",
      dateAcquired: "2022-03-02",
      description: "Estate of Corin Quenneville, TIN 00-0899790, 03/02/2022",
      specialGainCode: "F",
      deferredGain: { shortTerm: 12000 },
      events: [
        {
          date: "2025-10-15",
          description: "Distribution of $4,500",
          includedGain: { shortTerm: 4500 },
        },
      ],
      heldAtYearEnd: true,
    },
    { shortTerm: 7500 },
  ],
  [
    "lytle-gap",
    {
      qofEin: "00-0899705",
      dateAcquired: "2019-12-16",
      description: "10% interest",
      specialGainCode: "B",
      deferredGain: { longTerm: 20000 },
      formerQofEin: "00-0899611",
      heldAtYearEnd: true,
    },
  ],
  [
    "elm-creek",
    {
      qofEin: "00-0899706",
      dateAcquired: "2020-08-10",
      description: "1,000 units",
      deferredGain: { shortTerm: 1500, longTerm: 6000 },
      events: [
        {
          date: "2025-12-01",
          description: "Fund ceased to be a QOF",
          includedGain: { shortTerm: 1500, longTerm: 6000 },
        },
      ],
      heldAtYearEnd: false,
    },
  ],
];

/* Made in 2025 with the two sales' gains, within 180 days of each sale (Part II). */
const newFund = (ein: string, date: string, description: string, gain: QofGainAmounts) => ({
  qofEin: ein,
  dateAcquired: date,
  description,
  deferredGain: gain,
  heldAtYearEnd: true,
});

const LONG = { longTerm: LONG_SALE_DAY };
const SHORT = { shortTerm: SHORT_SALE_DAY };

const MADE_IN_2025: Investment[] = [
  [
    "abilene-one",
    newFund("00-0899711", "2025-04-15", "100 shares", { longTerm: 10000 }),
    undefined,
    LONG,
  ],
  [
    "abilene-two",
    newFund("00-0899712", "2025-05-01", "60 shares", { shortTerm: 6000 }),
    undefined,
    SHORT,
  ],
  [
    "buffalo-gap",
    newFund("00-0899713", "2025-06-20", "5% interest", { longTerm: 8000 }),
    undefined,
    LONG,
  ],
  [
    "cedar-gap",
    newFund("00-0899714", "2025-07-08", "50 shares", { shortTerm: 5000 }),
    undefined,
    SHORT,
  ],
  [
    "potosi",
    newFund("00-0899715", "2025-07-22", "2% interest", { longTerm: 1750 }),
    undefined,
    LONG,
  ],
  [
    "tuscola",
    newFund("00-0899716", "2025-08-05", "70 shares", { shortTerm: 3000, longTerm: 4000 }),
    undefined,
    { ...SHORT, ...LONG },
  ],
];

const investmentFacts = (investments: Investment[]): TaxFactRow[] =>
  investments.flatMap(([slug, value, yearEnd, periodStart]) => {
    const key = makeQofInvestmentFactKey(slug);
    const rows = [fact("capital_gains", key, value, `${STATED}, ${MADE_UP}.`)];
    if (periodStart !== undefined) {
      const note = `Stated by Larelle, 2026-12-02: the sale dates of the gains deferred (1099-B box 1c, Mesa Brokerage), ${MADE_UP}.`;
      rows.push(fact("capital_gains", qofPeriodStartKeyOf(key), periodStart, note));
    }
    if (yearEnd === undefined) return rows;
    return [...rows, fact("capital_gains", qofYearEndGainKeyOf(key), yearEnd, `${STATED}.`)];
  });

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LARELLE_USER_ID, taxYear: LARELLE_TAX_YEAR, suffix, value });

export const larelleFacts: TaxFactRow[] = [
  idFact("name.first", LARELLE.firstName),
  idFact("name.last", LARELLE.lastName),
  idFact("ssn", LARELLE.ssn),
  idFact("dob", "08/30/1979"),
  idFact("address.street", LARELLE.street),
  idFact("address.city", LARELLE.city),
  idFact("address.state", LARELLE.state),
  idFact("address.zip", LARELLE.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "325-555-0197"),
  fact(
    "wages",
    makeW2FactKey("callahan-divide"),
    w2,
    `W-2 from Callahan Divide Surveying, ${MADE_UP}.`,
  ),
  fact(
    "investment_income",
    makeTradeFactKey("mesa-brokerage", longTermSale.tradeId),
    longTermSale,
    `1099-B from Mesa Brokerage, ${MADE_UP}.`,
  ),
  fact(
    "investment_income",
    makeTradeFactKey("mesa-brokerage", shortTermSale.tradeId),
    shortTermSale,
    `1099-B from Mesa Brokerage, ${MADE_UP}.`,
  ),
  ...investmentFacts(EARLIER),
  ...investmentFacts(MADE_IN_2025),
];
