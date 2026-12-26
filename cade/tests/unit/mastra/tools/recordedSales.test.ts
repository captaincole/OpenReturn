import type { TradeFactValue } from "@openreturn/engine/facts";
import { describe, expect, it } from "vitest";
import {
  baseTradeId,
  matchSales,
  type RecordedSale,
  type Sale,
} from "../../../../src/mastra/tools/ingest/recordedSales.js";

const trade = (value: Partial<TradeFactValue> = {}): TradeFactValue => {
  const sale = {
    description: "ACME INC",
    symbol: "ACME",
    quantity: 10,
    dateAcquired: "01/02/24",
    dateSold: "03/04/25",
    proceeds: 3000,
    costBasis: 1000,
    ...value,
  };
  return { ...sale, tradeId: baseTradeId(sale) };
};
const sale = (value?: Partial<TradeFactValue>, correctsTradeId?: string): Sale => ({
  trade: trade(value),
  box: "partII.boxD",
  correctsTradeId,
});
const recorded = (
  tradeId: string,
  value?: Partial<TradeFactValue>,
  earlier: TradeFactValue[] = [],
): RecordedSale => ({ tradeId, trade: trade(value), box: "partII.boxD", earlier }) as RecordedSale;

const BASE = "acme-2025-03-04-q10";

describe("baseTradeId", () => {
  it("names the security, the sale date and the quantity", () => {
    expect(baseTradeId(trade({ quantity: 10.5 }))).toBe("acme-2025-03-04-q10.5");
    expect(baseTradeId(trade({ quantity: undefined }))).toBe("acme-2025-03-04-qnone");
  });

  it.each(["03/04/25", "3/4/25", "03/04/2025"])("reads %s as one day", (dateSold) => {
    expect(baseTradeId(trade({ dateSold }))).toBe(BASE);
  });

  it("takes the CUSIP, then the name, when the symbol is blank", () => {
    expect(baseTradeId(trade({ symbol: "", cusip: "000000AA0" }))).toMatch(/^000000aa0-/);
    expect(baseTradeId(trade({ symbol: "", cusip: "" }))).toMatch(/^acme-inc-/);
  });

  it("does not fail on a saved sale that lacks a date", () => {
    expect(baseTradeId({ symbol: "ACME" })).toBe("acme--qnone");
  });
});

describe("matchSales", () => {
  const ids = (sales: Sale[], before: RecordedSale[], additionalLots = false) =>
    matchSales(sales, before, additionalLots).map((match) => match?.tradeId);

  it("pairs each row with one recorded sale", () => {
    const lots = [recorded(BASE), recorded(`${BASE}-2`, { proceeds: 3100 })];
    expect(ids([sale({ proceeds: 3100 }), sale()], lots)).toEqual([`${BASE}-2`, BASE]);
    expect(ids([sale(), sale()], [recorded(BASE)], true)).toEqual([BASE, undefined]);
  });

  it("adds sales unlike any recorded one", () => {
    const unlike = { proceeds: 3100 };
    const call = [sale({ ...unlike, quantity: 11 }), sale({ ...unlike, symbol: "OTHR" })];
    expect(ids(call, [recorded(BASE)])).toEqual([undefined, undefined]);
  });

  it("names every sale it stops at, with what differs", () => {
    const lots = [recorded(BASE), recorded(`${BASE}-2`, { proceeds: 3100 })];
    const call = [
      sale(),
      sale({ costBasis: undefined }),
      sale({ symbol: "OTHR", proceeds: 1 }),
      sale({ symbol: "" }),
    ];
    const refusal = () => matchSales(call, lots, false);
    expect(refusal).toThrow(`recorded as ${BASE}, one of 2 such sales (the same amounts).`);
    expect(refusal).toThrow("(costBasis 1000 recorded, blank in this call).");
    expect(refusal).toThrow("(security acme recorded, acme-inc in this call).");
    expect(refusal).not.toThrow("othr");
  });

  it("stops at what a sale was before its correction, also as an additional lot", () => {
    const corrected = recorded(BASE, { quantity: 90 }, [trade()]);
    const line = `recorded as ${BASE}, replaced since (quantity 90 recorded, 10 in this call).`;
    for (const additionalLots of [false, true])
      expect(() => ids([sale()], [corrected], additionalLots)).toThrow(line);
    expect(ids([sale(), sale({ quantity: 90 })], [corrected], true)).toEqual([undefined, BASE]);
  });

  it("another box is another sale or a correction", () => {
    const short: Sale = { ...sale(), box: "partI.boxA" };
    expect(() => ids([short], [recorded(BASE)])).toThrow(/box partII.boxD recorded, partI.boxA/);
    expect(ids([{ ...short, correctsTradeId: BASE }], [recorded(BASE)])).toEqual([BASE]);
  });

  it("takes a correction next to another lot of the same day and quantity", () => {
    const call = [sale({ proceeds: 3200 }, `${BASE}-2`), sale()];
    const lots = [recorded(BASE), recorded(`${BASE}-2`, { proceeds: 3100 })];
    expect(ids(call, lots)).toEqual([`${BASE}-2`, BASE]);
  });
});
