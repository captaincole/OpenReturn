import { RequestContext } from "@mastra/core/request-context";
import type { TradeFactValue } from "@openreturn/engine/facts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

/*
 * Shares from an employer with a printed basis of $0: what ingest-1099-b asks
 * about, what each answer records, and what keeps the return from being ready
 * to file until then. app.db is a throwaway file, and each test has its own user.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-employer-shares-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { listFactsByKeys, listOpenQuestions } = await import("../../../../src/mastra/db/taxFacts");
const { loadAndEvaluateScenario } = await import("../../../../src/mastra/loadScenario");
const { buildCaseStateForScenario } = await import("../../../../src/mastra/tools/core/caseState");
const { recordTaxFacts } = await import("../../../../src/mastra/tools/core/taxFacts");
const { ingest1099B } = await import("../../../../src/mastra/tools/ingest/ingest1099B");
const { recordEmployerShares } =
  await import("../../../../src/mastra/tools/entities/recordEmployerShares");

const YEAR = 2025;
let scope = { userId: "", filingId: "" };

beforeEach(async () => {
  scope = { userId: crypto.randomUUID(), filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
});

const call = async <T>(tool: unknown, input: unknown): Promise<T> =>
  (tool as { execute: (input: unknown, context: unknown) => Promise<T> }).execute(input, {
    requestContext: new RequestContext<CadeRequestContext>([
      ["userId", scope.userId],
      ["userEmail", "shares@example.com"],
    ]),
  });

interface Ingested {
  tradeIds: string[];
  employerSharesToAskAbout?: Array<{ company: string; sales: Array<{ tradeKey: string }> }>;
}
interface Recorded {
  settled: string[];
  stillOpen: string[];
  openQuestion: string | null;
}

const LOT_1 = {
  description: "MADE INC",
  symbol: "MADE",
  quantity: 100,
  dateAcquired: "03/14/25",
  dateSold: "05/20/25",
  proceeds: 8700,
  costBasis: 0,
  term: "short_term",
  basisReported: true,
};
const LOT_2 = { ...LOT_1, quantity: 120, dateSold: "11/12/25", proceeds: 12300 };
const KEY_1 = "account.example-broker.trades.made-2025-05-20-q100";
const KEY_2 = "account.example-broker.trades.made-2025-11-12-q120";

const ingest = (trades: unknown[], form = "1099-B") =>
  call<Ingested>(ingest1099B, {
    year: YEAR,
    payer: { name: "Example Broker", tin: "00-0000002" },
    form,
    trades,
  });

const answer = (
  given: string,
  sales: Array<{ tradeKey: string; amountInWages?: number }>,
  sourceNote = "Stock Plan Transactions Supplement",
) => call<Recorded>(recordEmployerShares, { answer: given, sales, sourceNote });

const saleOf = async (tradeKey: string) => {
  const [fact] = await listFactsByKeys(scope, YEAR, [tradeKey]);
  return fact.value as TradeFactValue;
};

const evaluate = () => loadAndEvaluateScenario(scope, { id: scope.filingId, taxYear: YEAR });
const heldKeys = async () => buildCaseStateForScenario(await evaluate()).pendingAssumptions;
const boxTotals = async () => (await evaluate()).filingInfo.form8949BoxTotals ?? {};

describe("ingest-1099-b with a printed basis of $0", () => {
  it("names each company once, with all its sales", async () => {
    const other = { ...LOT_1, description: "OTHER CO", symbol: "OTHR" };
    const { employerSharesToAskAbout } = await ingest([LOT_2, LOT_1, other]);
    expect(employerSharesToAskAbout).toEqual([
      {
        company: "MADE INC",
        sales: [
          {
            tradeKey: KEY_1,
            quantity: 100,
            dateAcquired: "03/14/25",
            dateSold: "05/20/25",
            proceeds: 8700,
          },
          {
            tradeKey: KEY_2,
            quantity: 120,
            dateAcquired: "03/14/25",
            dateSold: "11/12/25",
            proceeds: 12300,
          },
        ],
      },
      { company: "OTHER CO", sales: [expect.objectContaining({ proceeds: 8700 })] },
    ]);
  });

  it("adds the sales of an earlier call to the same company's question", async () => {
    await ingest([LOT_1]);
    const { employerSharesToAskAbout } = await ingest([LOT_2]);
    expect(employerSharesToAskAbout).toHaveLength(1);
    expect(employerSharesToAskAbout?.[0].sales.map((sale) => sale.tradeKey)).toEqual([
      KEY_1,
      KEY_2,
    ]);
  });

  it.each([
    ["a basis above $0", { costBasis: 8000 }, "1099-B"],
    ["a blank basis", { costBasis: undefined, basisReported: false }, "1099-B"],
    ["property that is not stock", { notStock: true }, "1099-B"],
    ["a sale with code B on it", { adjustmentCode: "B", adjustmentAmount: -8000 }, "1099-B"],
    ["a digital asset", {}, "1099-DA"],
  ])("does not ask about %s", async (_name, change, form) => {
    const result = await ingest([{ ...LOT_1, ...change }], form);
    expect(result).not.toHaveProperty("employerSharesToAskAbout");
    expect(await heldKeys()).toEqual([]);
  });

  it("keeps the printed $0 on the sale and holds the return", async () => {
    await ingest([LOT_1]);
    expect(await saleOf(KEY_1)).toMatchObject({ proceeds: 8700, costBasis: 0 });
    expect(await heldKeys()).toEqual([`${KEY_1}.reported_basis`]);
    expect(buildCaseStateForScenario(await evaluate()).readyToFile).toBe(false);
  });
});

describe("record-employer-shares", () => {
  it("records code B and the correction for RSUs, and the gain falls to $1,000 (21,000 - 0 - 20,000)", async () => {
    await ingest([LOT_1, LOT_2]);
    const result = await answer("rsu", [
      { tradeKey: KEY_1, amountInWages: 8000 },
      { tradeKey: KEY_2, amountInWages: 12000 },
    ]);
    expect(result).toEqual({ settled: [KEY_1, KEY_2], stillOpen: [], openQuestion: null });
    expect(await saleOf(KEY_1)).toMatchObject({
      proceeds: 8700,
      costBasis: 0,
      adjustmentCode: "B",
      adjustmentAmount: -8000,
    });
    expect((await boxTotals())["partI.boxA"]).toMatchObject({
      proceeds: 21000,
      cost: 0,
      adjustment: -20000,
    });
    expect(await heldKeys()).toEqual([]);
  });

  it("puts the correct basis in column (e) when the broker did not report the $0", async () => {
    await ingest([{ ...LOT_1, basisReported: false }]);
    await answer("rsu", [{ tradeKey: KEY_1, amountInWages: 8000 }]);
    expect((await boxTotals())["partI.boxB"]).toMatchObject({
      proceeds: 8700,
      cost: 8000,
      adjustment: 0,
    });
    /* A corrected amount replaces the first one. */
    await answer("rsu", [{ tradeKey: KEY_1, amountInWages: 8100 }]);
    expect((await boxTotals())["partI.boxB"]).toMatchObject({ cost: 8100 });
  });

  it("keeps the $0 when the shares are not from an employer", async () => {
    await ingest([LOT_1]);
    await answer("not_from_employer", [{ tradeKey: KEY_1 }], "Verbal, 2026-12-22");
    const sale = await saleOf(KEY_1);
    expect(sale.costBasis).toBe(0);
    expect(sale.adjustmentCode).toBeUndefined();
    expect(await heldKeys()).toEqual([]);
  });

  it("asks an open question, once, for RSUs with no amount, and holds only that sale", async () => {
    await ingest([LOT_1, LOT_2]);
    const sales = [{ tradeKey: KEY_1, amountInWages: 8000 }, { tradeKey: KEY_2 }];
    await answer("rsu", sales);
    const result = await answer("rsu", sales);
    expect(result).toMatchObject({ settled: [KEY_1], stillOpen: [KEY_2] });
    const questions = await listOpenQuestions(scope);
    expect(questions.map((row) => row.question)).toEqual([result.openQuestion]);
    expect(result.openQuestion).toContain("MADE INC shares sold on 11/12/25");
    expect(await heldKeys()).toEqual([`${KEY_2}.reported_basis`]);
  });

  it("stops with an open question for stock options and purchase plans", async () => {
    await ingest([LOT_1]);
    const result = await answer("other_stock_plan", [{ tradeKey: KEY_1 }]);
    expect(result).toMatchObject({ settled: [], stillOpen: [KEY_1] });
    expect(result.openQuestion).toContain("A CPA must find");
    expect(await listOpenQuestions(scope)).toHaveLength(1);
    expect((await saleOf(KEY_1)).adjustmentCode).toBeUndefined();
    expect(await heldKeys()).toEqual([`${KEY_1}.reported_basis`]);
  });

  it.each([
    ["rsu", 8000],
    ["not_from_employer", undefined],
  ])(
    "refuses to reopen a sale answered %s: it could not hold the return again",
    async (first, amount) => {
      await ingest([LOT_1]);
      await answer(first, [{ tradeKey: KEY_1, amountInWages: amount }]);
      const before = await saleOf(KEY_1);
      await expect(answer("other_stock_plan", [{ tradeKey: KEY_1 }])).rejects.toThrow(
        /a CPA must correct this sale/,
      );
      expect(await saleOf(KEY_1)).toEqual(before);
      expect(await listOpenQuestions(scope)).toEqual([]);
    },
  );

  it("keeps the correction when the same statement is read again", async () => {
    await ingest([LOT_1]);
    await answer("rsu", [{ tradeKey: KEY_1, amountInWages: 8000 }]);
    const again = await ingest([LOT_1]);
    expect(again).not.toHaveProperty("employerSharesToAskAbout");
    expect(await saleOf(KEY_1)).toMatchObject({ adjustmentCode: "B", adjustmentAmount: -8000 });
  });

  it("takes the basis of a corrected statement as the answer", async () => {
    await ingest([LOT_1]);
    await ingest([{ ...LOT_1, costBasis: 8000 }]);
    expect((await boxTotals())["partI.boxA"]).toMatchObject({ cost: 8000, adjustment: 0 });
    expect(await heldKeys()).toEqual([]);
  });

  it.each([
    ["an unknown sale", "rsu", { tradeKey: "account.x.trades.y", amountInWages: 1 }],
    ["an amount of $0", "rsu", { tradeKey: KEY_1, amountInWages: 0 }],
    ["an amount for a purchase plan", "other_stock_plan", { tradeKey: KEY_1, amountInWages: 9 }],
    ["a sale with a printed basis", "rsu", { tradeKey: KEY_2, amountInWages: 12000 }],
  ])("refuses %s and records nothing", async (_name, given, sale) => {
    await ingest([LOT_1, { ...LOT_2, costBasis: 5000 }]);
    await expect(answer(given, [sale])).rejects.toThrow(/Nothing was recorded/);
    expect(await heldKeys()).toEqual([`${KEY_1}.reported_basis`]);
  });
});

/* The engine reads box 1e first: a basis recorded by hand would end the question and change no line. */
describe("record-tax-facts", () => {
  it("refuses a basis for a sale that waits for the answer", async () => {
    await ingest([LOT_1]);
    const fact = {
      category: "capital_gains",
      key: `${KEY_1}.reported_basis`,
      value: 8000,
      sourceNote: "verbal",
    };
    await expect(call(recordTaxFacts, { year: YEAR, facts: [fact] })).rejects.toThrow(
      /record-employer-shares/,
    );
    expect(await heldKeys()).toEqual([`${KEY_1}.reported_basis`]);
  });

  it("still takes a basis for a sale whose box 1e is blank", async () => {
    await ingest([{ ...LOT_1, costBasis: undefined, basisReported: false }]);
    const fact = {
      category: "capital_gains",
      key: `${KEY_1}.reported_basis`,
      value: 8000,
      sourceNote: "verbal",
    };
    await call(recordTaxFacts, { year: YEAR, facts: [fact] });
    expect((await boxTotals())["partI.boxB"]).toMatchObject({ cost: 8000 });
  });
});
