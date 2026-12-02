/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the W-2, the 1099-DIV and the 1099-B
 * would print them, two private sales, and her answers.
 */

import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  makeDividendFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type DividendFactValue,
  type TradeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ARINVAR_USER_ID = "arinvar-synthetic";
export const ARINVAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const BROKER = "inland-empire-brokerage";
const PRIVATE = "private-sales";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ARINVAR_USER_ID,
  taxYear: ARINVAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ARINVAR = {
  firstName: "Arinvar",
  lastName: "Coldmere",
  ssn: "400-00-7731",
  street: "2210 Latah Creek Lane",
  city: "Spokane",
  state: "WA",
  zip: "99224",
};

const address = {
  line1: ARINVAR.street,
  city: ARINVAR.city,
  state: ARINVAR.state,
  zip: ARINVAR.zip,
};

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Palouse Grain Logistics Inc",
  employerEin: "00-0007731",
  employerAddress: { line1: "800 Freight Way", city: "Spokane Valley", state: "WA", zip: "99216" },
  employee: { firstName: ARINVAR.firstName, lastName: ARINVAR.lastName, ssn: ARINVAR.ssn, address },
  box1: 140000,
  box2: 22000,
  box3: 140000,
  box4: 8680,
  box5: 140000,
  box6: 2030,
};

/* A REIT fund: capital gain distributions with unrecaptured section 1250 gain (2b) and a collectibles gain (2d). */
const dividends: DividendFactValue = {
  payerName: "Inland Empire Brokerage",
  payerTin: "00-0007732",
  box1a: 6000,
  box1b: 4000,
  box2a: 3000,
  box2b: 1200,
  box2d: 400,
};

/*
 * The 1099-B (boxes A, B, D, E) and two private sales (boxes C and F). Column
 * (f) codes: W a wash sale loss disallowed, E selling expenses, C collectibles.
 */
export const ARINVAR_SALES: Array<{ account: string; box: string; trade: TradeFactValue }> = [
  {
    account: BROKER,
    box: "partI.boxA",
    trade: {
      tradeId: "ieb-a-01",
      description: "CASCADE ROBOTICS INC",
      quantity: 200,
      dateAcquired: "01/15/2025",
      dateSold: "06/10/2025",
      proceeds: 8000,
      costBasis: 10000,
      adjustmentCode: "W",
      adjustmentAmount: 1200,
    },
  },
  {
    account: BROKER,
    box: "partI.boxB",
    trade: {
      tradeId: "ieb-b-01",
      description: "SPOKANE BIOTECH CORP",
      quantity: 150,
      dateAcquired: "02/03/2025",
      dateSold: "08/22/2025",
      proceeds: 3000,
      costBasis: 4000,
      adjustmentCode: "W",
      adjustmentAmount: 500,
    },
  },
  {
    account: PRIVATE,
    box: "partI.boxC",
    trade: {
      tradeId: "pvt-c-01",
      description: "10 oz gold bullion bars",
      quantity: 2,
      dateAcquired: "03/01/2025",
      dateSold: "11/15/2025",
      proceeds: 9000,
      costBasis: 8600,
      adjustmentCode: "E",
      adjustmentAmount: -150,
    },
  },
  {
    account: BROKER,
    box: "partII.boxD",
    trade: {
      tradeId: "ieb-d-01",
      description: "COLUMBIA GOLD TRUST",
      quantity: 120,
      dateAcquired: "05/10/2019",
      dateSold: "07/14/2025",
      proceeds: 30000,
      costBasis: 18000,
      adjustmentCode: "C",
      adjustmentAmount: 0,
    },
  },
  {
    account: BROKER,
    box: "partII.boxD",
    trade: {
      tradeId: "ieb-d-02",
      description: "NORTHWEST UTILITIES CO",
      quantity: 100,
      dateAcquired: "04/02/2021",
      dateSold: "10/06/2025",
      proceeds: 7000,
      costBasis: 9000,
      adjustmentCode: "W",
      adjustmentAmount: 600,
    },
  },
  {
    account: BROKER,
    box: "partII.boxE",
    trade: {
      tradeId: "ieb-e-01",
      description: "PALOUSE MILLING CO",
      quantity: 400,
      dateAcquired: "09/14/1999",
      dateSold: "03/18/2025",
      proceeds: 12000,
      costBasis: 3000,
      adjustmentCode: "E",
      adjustmentAmount: -250,
    },
  },
  {
    account: PRIVATE,
    box: "partII.boxF",
    trade: {
      tradeId: "pvt-f-01",
      description: "Oil painting, Harvest at Steptoe Butte",
      quantity: 1,
      dateAcquired: "06/01/2015",
      dateSold: "09/30/2025",
      proceeds: 25000,
      costBasis: 15000,
      adjustmentCode: "CE",
      adjustmentAmount: -2000,
    },
  },
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ARINVAR_USER_ID, taxYear: ARINVAR_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

const SALE_SOURCE: Record<string, string> = {
  [BROKER]: "Inland Empire Brokerage consolidated 1099-B.",
  [PRIVATE]: `${VERBAL}: her bill of sale and records for a private sale.`,
};

export const arinvarFacts: TaxFactRow[] = [
  idFact("name.first", ARINVAR.firstName),
  idFact("name.last", ARINVAR.lastName),
  idFact("ssn", ARINVAR.ssn),
  idFact("dob", "02/11/1979"),
  idFact("address.street", ARINVAR.street),
  idFact("address.city", ARINVAR.city),
  idFact("address.state", ARINVAR.state),
  idFact("address.zip", ARINVAR.zip),
  idFact("occupation", "Freight planner"),
  idFact("phone", "509-555-0147"),
  fact(
    "wages",
    makeW2FactKey("palouse-grain-logistics"),
    w2,
    "W-2 from Palouse Grain Logistics Inc.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey(BROKER),
    dividends,
    "Inland Empire Brokerage consolidated 1099-DIV.",
  ),
  ...ARINVAR_SALES.map(({ account, trade }) =>
    fact(
      "investment_income",
      makeTradeFactKey(account, trade.tradeId),
      trade,
      SALE_SOURCE[account],
    ),
  ),
  fact(
    "capital_gains",
    CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm,
    1000,
    `${VERBAL}: line 8 of last year's Capital Loss Carryover Worksheet.`,
  ),
  fact(
    "capital_gains",
    CAPITAL_LOSS_CARRYOVER_KEYS.longTerm,
    500,
    `${VERBAL}: line 13 of last year's Capital Loss Carryover Worksheet.`,
  ),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: employer coverage all year.`,
  ),
];
