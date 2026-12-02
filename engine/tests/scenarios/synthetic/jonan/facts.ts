/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 and the sales as the Forms 1099-B and
 * 1099-DA and his own records would print them, with the column (f) code and
 * column (g) amount of each adjusted sale.
 */

import {
  makeTradeFactKey,
  makeW2FactKey,
  type Form8949Box,
  type TradeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JONAN_USER_ID = "jonan-synthetic";
export const JONAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JONAN_USER_ID,
  taxYear: JONAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const JONAN = {
  taxpayer: { firstName: "Jonan", lastName: "Velbrook", ssn: "400-00-8949" },
  street: "77 Pecan Hollow Road",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = { line1: JONAN.street, city: JONAN.city, state: JONAN.state, zip: JONAN.zip };

const jonanW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Caemlyn Survey Works",
  employerEin: "00-0008949",
  employerAddress: address,
  employee: { ...JONAN.taxpayer, address },
  box1: 88000,
  box2: 11500,
  box3: 88000,
  box4: 5456,
  box5: 88000,
  box6: 1276,
};

/* One sale: its box (the Form 8949 box decision), where it comes from, and the sale as printed. */
export interface JonanSale {
  account: string;
  box: Form8949Box;
  source: string;
  trade: TradeFactValue;
}

const BROKER = "Two Rivers Brokerage, Form 1099-B";
const EXCHANGE = "Tear Coin Exchange, Form 1099-DA";
const OWN_RECORDS = "Verbal, 2026-11-29: his own records (no Form 1099-B or 1099-DA)";

/* Ten plain box A sales: 10 shares each, $1,000 proceeds, $900 basis. */
const PLAIN_NAMES = [
  "ALDER CREEK SYSTEMS",
  "BRAMBLE FOODS INC",
  "COPPER FIELD MINING",
  "DUNMORE RETAIL CO",
  "EASTWIND AIR CORP",
  "FALLOW GRAIN TRUST",
  "GLENHAVEN BIOTECH",
  "HOLLOWAY STEEL INC",
  "IRONBARK CAPITAL",
  "JUNIPER LOGISTICS",
];

const plainBoxA: JonanSale[] = PLAIN_NAMES.map((description, index) => ({
  account: "two-rivers",
  box: "partI.boxA",
  source: BROKER,
  trade: {
    tradeId: `trb-a-${String(index + 1).padStart(2, "0")}`,
    description,
    quantity: 10,
    dateAcquired: "01/13/25",
    dateSold: "06/16/25",
    proceeds: 1000,
    costBasis: 900,
  },
}));

const sale = (
  account: string,
  box: Form8949Box,
  source: string,
  trade: TradeFactValue,
): JonanSale => ({ account, box, source, trade });

export const JONAN_SALES: JonanSale[] = [
  ...plainBoxA,
  // Box A: a wash sale; box 1g disallows the whole $800 loss (code W).
  sale("two-rivers", "partI.boxA", BROKER, {
    tradeId: "trb-a-11",
    description: "ORCHARD MEDIA INC",
    quantity: 60,
    dateAcquired: "01/06/25",
    dateSold: "03/03/25",
    proceeds: 4200,
    costBasis: 5000,
    adjustmentCode: "W",
    adjustmentAmount: 800,
  }),
  // Box A, the twelfth row: a second page. A commission the 1099-B does not reflect (code E), in cents.
  sale("two-rivers", "partI.boxA", BROKER, {
    tradeId: "trb-a-12",
    description: "KESTREL OPTICS LTD",
    quantity: 25,
    dateAcquired: "02/18/25",
    dateSold: "08/29/25",
    proceeds: 2500.4,
    costBasis: 2000.15,
    adjustmentCode: "E",
    adjustmentAmount: -35.2,
  }),
  // Box B: the 1099-B shows the gain as long-term; it is short-term (code T, -0-).
  sale("two-rivers", "partI.boxB", BROKER, {
    tradeId: "trb-b-01",
    description: "PINEWOOD BANCORP",
    quantity: 50,
    dateAcquired: "02/03/25",
    dateSold: "07/15/25",
    proceeds: 3000,
    costBasis: 2600,
    adjustmentCode: "T",
  }),
  /*
   * Box C: private shares he sold himself for $5,000, with a $150 transfer fee. With no
   * statement, column (d) takes the net proceeds (irs-8949-inst-2025::sec::part-ii::b17): $4,850.
   */
  sale("own-records", "partI.boxC", OWN_RECORDS, {
    tradeId: "own-c-01",
    description: "LANTERN ROBOTICS LLC UNITS",
    quantity: 200,
    dateAcquired: "01/15/25",
    dateSold: "10/30/25",
    proceeds: 4850,
    costBasis: 4000,
  }),
  // Box G: a digital asset, basis reported, no adjustment.
  sale("tear-coin", "partI.boxG", EXCHANGE, {
    tradeId: "tce-g-01",
    description: "ETH (Ether)",
    quantity: 0.5,
    dateAcquired: "05/05/25",
    dateSold: "11/05/25",
    proceeds: 2100,
    costBasis: 1600,
  }),
  // Box H: a digital asset, basis not reported, a $12 network fee the 1099-DA leaves out (code E).
  sale("tear-coin", "partI.boxH", EXCHANGE, {
    tradeId: "tce-h-01",
    description: "SOL (Solana)",
    quantity: 40,
    dateAcquired: "03/10/25",
    dateSold: "09/22/25",
    proceeds: 6400,
    costBasis: 5200,
    adjustmentCode: "E",
    adjustmentAmount: -12,
  }),
  // Box I: a digital asset sold from his own wallet, no 1099-DA.
  sale("own-wallet", "partI.boxI", OWN_RECORDS, {
    tradeId: "own-i-01",
    description: "DOT (Polkadot)",
    quantity: 300,
    dateAcquired: "04/01/25",
    dateSold: "08/01/25",
    proceeds: 1500,
    costBasis: 1800,
  }),
  // Box D: a plain long-term sale.
  sale("two-rivers", "partII.boxD", BROKER, {
    tradeId: "trb-d-01",
    description: "NORTHGATE RAIL CORP",
    quantity: 100,
    dateAcquired: "06/01/22",
    dateSold: "03/14/25",
    proceeds: 8000,
    costBasis: 5000,
  }),
  // Box D: a $300 wash sale and a $40 fee, two codes stated as "WE"; the net adjustment is $260.
  sale("two-rivers", "partII.boxD", BROKER, {
    tradeId: "trb-d-02",
    description: "HARBOR LIGHT FOODS",
    quantity: 80,
    dateAcquired: "01/10/21",
    dateSold: "02/20/25",
    proceeds: 3700,
    costBasis: 4000,
    adjustmentCode: "WE",
    adjustmentAmount: 260,
  }),
  // Box E: he received the 1099-B as nominee for his sister, the owner (code N).
  sale("two-rivers", "partII.boxE", BROKER, {
    tradeId: "trb-e-01",
    description: "CLOVER MUTUAL FUND",
    quantity: 120,
    dateAcquired: "05/01/20",
    dateSold: "06/30/25",
    proceeds: 6000,
    costBasis: 4000,
    adjustmentCode: "N",
    adjustmentAmount: -2000,
  }),
  // Box F: private stock; he postpones $5,000 of the gain under a rollover (code R).
  sale("own-records", "partII.boxF", OWN_RECORDS, {
    tradeId: "own-f-01",
    description: "RIDGEWAY VENTURES INC",
    quantity: 300,
    dateAcquired: "02/01/21",
    dateSold: "05/20/25",
    proceeds: 20000,
    costBasis: 8000,
    adjustmentCode: "R",
    adjustmentAmount: -5000,
  }),
  // Box J: a digital asset, basis reported, a loss.
  sale("tear-coin", "partII.boxJ", EXCHANGE, {
    tradeId: "tce-j-01",
    description: "AVAX (Avalanche)",
    quantity: 50,
    dateAcquired: "07/07/23",
    dateSold: "07/08/25",
    proceeds: 1200,
    costBasis: 2000,
  }),
  // Box K: a digital asset, basis not reported; the 1099-DA shows the gain as short-term (code T, -0-).
  sale("tear-coin", "partII.boxK", EXCHANGE, {
    tradeId: "tce-k-01",
    description: "LTC (Litecoin)",
    quantity: 20,
    dateAcquired: "01/02/23",
    dateSold: "04/15/25",
    proceeds: 1900,
    costBasis: 1000,
    adjustmentCode: "T",
  }),
  /*
   * Box L: a digital asset from his own wallet, a $50 transaction cost stated as code E. With no
   * Form 1099-DA the engine prints the net proceeds, $9,450, and leaves (f) and (g) blank.
   */
  sale("own-wallet", "partII.boxL", OWN_RECORDS, {
    tradeId: "own-l-01",
    description: "BTC (Bitcoin)",
    quantity: 0.1,
    dateAcquired: "03/03/22",
    dateSold: "12/01/25",
    proceeds: 9500,
    costBasis: 4000,
    adjustmentCode: "E",
    adjustmentAmount: -50,
  }),
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JONAN_USER_ID, taxYear: JONAN_TAX_YEAR, suffix, value });

export const jonanFacts: TaxFactRow[] = [
  idFact("name.first", JONAN.taxpayer.firstName),
  idFact("name.last", JONAN.taxpayer.lastName),
  idFact("ssn", JONAN.taxpayer.ssn),
  idFact("dob", "04/22/1984"),
  idFact("address.street", JONAN.street),
  idFact("address.city", JONAN.city),
  idFact("address.state", JONAN.state),
  idFact("address.zip", JONAN.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "512-555-0149"),
  fact("wages", makeW2FactKey("caemlyn-survey"), jonanW2, "W-2 from Caemlyn Survey Works."),
  ...JONAN_SALES.map(({ account, source, trade }) =>
    fact("investment_income", makeTradeFactKey(account, trade.tradeId), trade, source),
  ),
];
