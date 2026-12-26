import { describe, expect, it } from "vitest";
import {
  makeForm8949BoxDecisionKey,
  makeReportedBasisFactKey,
  makeStatedQuantityFactKey,
  makeTradeFactKey,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import { partitionTrades } from "../../../../src/federal/8949/partitionTrades.js";
import { termOfDates } from "../../../../src/federal/8949/term.js";

type Fact = { key: string; category: string; value: unknown };

const sale = (value: Partial<TradeFactValue> = {}): Fact => ({
  key: makeTradeFactKey("etrade", "etr-d-01"),
  category: "investment_income",
  value: {
    tradeId: "etr-d-01",
    description: "intuit stock",
    dateAcquired: "12/01/2021",
    dateSold: "11/27/2025",
    proceeds: 76100,
    costBasis: 38991,
    ...value,
  },
});

const stated: Fact = {
  key: makeStatedQuantityFactKey("etrade", "etr-d-01"),
  category: "capital_gains",
  value: 100,
};

describe("partitionTrades: the number of shares (Form 8949 column (a))", () => {
  it("keeps the count the broker printed", () => {
    const { boxed, missingQuantityKeys } = partitionTrades([sale({ quantity: 40 })], new Map());
    expect(boxed[0]?.trade.quantity).toBe(40);
    expect(missingQuantityKeys).toEqual([]);
  });

  it("takes the count the taxpayer stated when box 1a printed none", () => {
    const { boxed, missingQuantityKeys } = partitionTrades([sale(), stated], new Map());
    expect(boxed[0]?.trade.quantity).toBe(100);
    expect(missingQuantityKeys).toEqual([]);
  });

  it("does not ask when box 1a printed the count", () => {
    const { missingQuantityKeys } = partitionTrades(
      [sale({ description: "91.207 sh SAMPLE INC" })],
      new Map(),
    );
    expect(missingQuantityKeys).toEqual([]);
  });

  it("asks for a name that starts with a digit but prints no count", () => {
    const { missingQuantityKeys } = partitionTrades([sale({ description: "3M CO" })], new Map());
    expect(missingQuantityKeys).toEqual([makeStatedQuantityFactKey("etrade", "etr-d-01")]);
  });

  it("names the stated-quantity key while the count is unknown", () => {
    const { boxed, missingQuantityKeys } = partitionTrades([sale()], new Map());
    expect(boxed[0]?.trade.quantity).toBeUndefined();
    expect(missingQuantityKeys).toEqual([makeStatedQuantityFactKey("etrade", "etr-d-01")]);
  });
});

/*
 * A trade id ends in the quantity ("-q10.5"), and a saved account slug can hold
 * a dot. A sale is on Form 8949 whatever dots its key has.
 */
describe("partitionTrades: a fact key with a dot in it", () => {
  const keyed = (key: string, value: unknown, category = "investment_income"): Fact => ({
    key,
    category,
    value,
  });
  const whole = sale().value;
  const FRACTION = "account.etrade.trades.acme-2025-11-27-q10.5";

  it.each([
    ["a fraction of a share", FRACTION],
    ["a second lot of that fraction", `${FRACTION}-2`],
    ["a very small quantity", "account.coinbase.trades.btc-2025-11-27-q1.5e-7"],
    ["an account slug", "account.j.p.morgan.trades.acme-2025-11-27-q10"],
    ["both", "account.j.p.morgan.trades.acme-2025-11-27-q10.5"],
  ])("keeps the sale: %s", (_, key) => {
    expect(partitionTrades([keyed(key, whole)], new Map()).factKeys).toEqual([key]);
  });

  it("counts a sale saved again under the clean spelling of its account once", () => {
    const id = "acme-2025-11-27-q10.5";
    const [first, again] = ["j.p.morgan", "j-p-morgan"].map((slug) => makeTradeFactKey(slug, id));
    const other = makeTradeFactKey("j.p.morgan", `${id}-2`);
    const rows = [first, again, other].map((key) => keyed(key, whole));
    expect(partitionTrades(rows, new Map()).factKeys).toEqual([again, other]);
  });

  it("reads the basis and the share count stated beside the sale", () => {
    const { boxed, missingBasisKeys, missingQuantityKeys } = partitionTrades(
      [
        keyed(FRACTION, { ...(whole as object), costBasis: undefined }),
        keyed(`${FRACTION}.reported_basis`, 500, "capital_gains"),
        keyed(`${FRACTION}.quantity`, 10.5, "capital_gains"),
      ],
      new Map(),
    );
    expect(boxed.map(({ basis, trade }) => [basis, trade.quantity])).toEqual([[500, 10.5]]);
    expect([missingBasisKeys, missingQuantityKeys]).toEqual([[], []]);
  });

  it("does not take a number stated beside a sale for a sale", () => {
    const rows = [
      keyed(`${FRACTION}.reported_basis`, 500),
      keyed("account.etrade.trades.acme-2025-11-27-q10.california_basis", 500),
    ];
    expect(partitionTrades(rows, new Map()).factKeys).toEqual([]);
  });
});

const boxDecision = (box: string) =>
  new Map<string, unknown>([[makeForm8949BoxDecisionKey("etr-d-01"), box]]);

/*
 * "To figure the holding period, begin counting on the day after you received
 * the property and include the day you disposed of it"
 * (irs-8949-inst-2025::sec::short-term-or-long-term::b01); long-term is "held
 * for more than 1 year" (26 U.S.C. 1222(3)).
 */
describe("partitionTrades: the term from the dates (Form 8949 Part I or Part II)", () => {
  const termOf = (dateAcquired: string | undefined, dateSold: string) => {
    const { boxed } = partitionTrades([sale({ dateAcquired, dateSold })], new Map());
    return boxed[0]?.box;
  };

  it("reads a two-digit year before 2000 as 19xx: 06/15/98 sold 03/10/25 is long-term", () => {
    expect(termOf("06/15/98", "03/10/25")).toBe("partII.boxD");
    expect(termOf("06/15/24", "03/10/25")).toBe("partI.boxA");
  });

  it("a sale on the first anniversary is short-term; the day after is long-term", () => {
    expect(termOf("03/01/2024", "03/01/2025")).toBe("partI.boxA");
    expect(termOf("03/01/2024", "03/02/2025")).toBe("partII.boxD");
  });

  it("a leap-day purchase sold on March 1 of the next year is long-term", () => {
    expect(termOf("02/29/2024", "03/01/2025")).toBe("partII.boxD");
    expect(termOf("02/29/2024", "02/28/2025")).toBe("partI.boxA");
  });

  /*
   * "report the disposition as a long-term gain (or loss) regardless of how
   * long you held the property" (short-term-or-long-term::b02; 26 U.S.C. 1223(9)).
   */
  it("inherited property is long-term", () => {
    expect(termOf("INHERITED", "03/10/25")).toBe("partII.boxD");
    expect(termOf("Inherited", "03/10/25")).toBe("partII.boxD");
  });
});

describe("partitionTrades: a term the dates cannot settle waits for the box", () => {
  it("asks for the box of a VARIOUS or blank acquisition date, and the sale waits", () => {
    for (const dateAcquired of ["VARIOUS", undefined, ""]) {
      const { boxed, missingTermKeys } = partitionTrades([sale({ dateAcquired })], new Map());
      expect(missingTermKeys).toEqual([makeForm8949BoxDecisionKey("etr-d-01")]);
      expect(boxed[0]?.waitsForAnswer).toBe(true);
    }
  });

  it("the box decision (the broker's box 2) settles it", () => {
    const { boxed, missingTermKeys } = partitionTrades(
      [sale({ dateAcquired: "VARIOUS" })],
      boxDecision("partII.boxD"),
    );
    expect(missingTermKeys).toEqual([]);
    expect(boxed[0]?.box).toBe("partII.boxD");
    expect(boxed[0]?.waitsForAnswer).toBeUndefined();
  });

  it("a box decision that is no box settles nothing: the dates do, else the box is asked for", () => {
    for (const notABox of ["D", "long_term", "partII.boxA"]) {
      const dated = partitionTrades([sale()], boxDecision(notABox));
      expect(dated.boxed.map(({ box }) => box)).toEqual(["partII.boxD"]);
      const various = partitionTrades([sale({ dateAcquired: "VARIOUS" })], boxDecision(notABox));
      expect(various.missingTermKeys).toEqual([makeForm8949BoxDecisionKey("etr-d-01")]);
    }
  });
});

describe("partitionTrades: a sale with no basis (Form 8949 column (e))", () => {
  const basisKey = makeReportedBasisFactKey("etrade", "etr-d-01");

  it("asks for the basis when box 1e is blank and the taxpayer stated none, and the sale waits", () => {
    const { boxed, missingBasisKeys } = partitionTrades(
      [sale({ costBasis: undefined })],
      new Map(),
    );
    expect(missingBasisKeys).toEqual([basisKey]);
    expect(boxed[0]?.basis).toBeUndefined();
    expect(boxed[0]?.waitsForAnswer).toBe(true);
  });

  it("takes the basis the taxpayer stated", () => {
    const reported: Fact = { key: basisKey, category: "capital_gains", value: 40000 };
    const { boxed, missingBasisKeys } = partitionTrades(
      [sale({ costBasis: undefined }), reported],
      new Map(),
    );
    expect(missingBasisKeys).toEqual([]);
    expect(boxed[0]?.basis).toBe(40000);
    expect(boxed[0]?.waitsForAnswer).toBeUndefined();
  });

  it("does not ask when the broker reported the basis, $0 included", () => {
    for (const costBasis of [38991, 0]) {
      const { missingBasisKeys } = partitionTrades([sale({ costBasis })], new Map());
      expect(missingBasisKeys).toEqual([]);
    }
  });
});

describe("termOfDates with a fact that lacks a date", () => {
  it("settles nothing when the date of sale is missing", () => {
    expect(termOfDates("01/02/2020", undefined)).toBeUndefined();
  });
});

/*
 * Law audit 8949-F7: with no box decision, a sale whose statement shows no
 * basis is box B or E, "without an amount shown for cost or other basis"
 * (irs-8949-inst-2025::sec::part-i::b03, part-ii::b03); box A or D is for a
 * sale "with an amount shown for cost or other basis" (part-i::b02, part-ii::b02).
 */
describe("partitionTrades: the box with no decision and no basis on the statement", () => {
  const boxOf = (trade: Partial<TradeFactValue>) =>
    partitionTrades([sale(trade)], new Map()).boxed[0]?.box;

  it("a long-term sale with a blank box 1e is box E; with a basis, box D", () => {
    expect(boxOf({ costBasis: undefined })).toBe("partII.boxE");
    expect(boxOf({})).toBe("partII.boxD");
  });

  it("a short-term sale with a blank box 1e is box B; with a basis, box A", () => {
    expect(boxOf({ dateAcquired: "01/02/2025", costBasis: undefined })).toBe("partI.boxB");
    expect(boxOf({ dateAcquired: "01/02/2025" })).toBe("partI.boxA");
  });

  it("the box decision still wins", () => {
    const { boxed } = partitionTrades([sale({ costBasis: undefined })], boxDecision("partII.boxF"));
    expect(boxed[0]?.box).toBe("partII.boxF");
  });
});

/*
 * Law audit 8949-F11: "For stock, include the number of shares"; "For a
 * digital asset, include ... the exact units sold"
 * (irs-8949-inst-2025::sec::part-ii::b15). A share count is asked only for
 * stock, and units only when the description lacks them.
 */
describe("partitionTrades: the count column (a) needs, by the kind of property", () => {
  it("asks no share count for property that is not stock", () => {
    const { missingQuantityKeys } = partitionTrades(
      [sale({ description: "US TREASURY NOTE 4.25% 2027", noShareCount: true })],
      new Map(),
    );
    expect(missingQuantityKeys).toEqual([]);
  });

  it("asks no units for a digital asset whose description starts with them", () => {
    const { missingQuantityKeys } = partitionTrades(
      [sale({ description: "0.5 BTC" })],
      boxDecision("partII.boxJ"),
    );
    expect(missingQuantityKeys).toEqual([]);
  });

  it("asks the units of a digital asset whose description has none", () => {
    const { missingQuantityKeys } = partitionTrades(
      [sale({ description: "BTC (Bitcoin)" })],
      boxDecision("partII.boxJ"),
    );
    expect(missingQuantityKeys).toEqual([makeStatedQuantityFactKey("etrade", "etr-d-01")]);
  });
});
