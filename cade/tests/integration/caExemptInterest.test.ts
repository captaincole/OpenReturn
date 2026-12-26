/*
 * A part-year resident answers through Cade, then a correction changes the
 * return. The ordinary fact editor does not know which 1099 answers to undo.
 */
import { RequestContext } from "@mastra/core/request-context";
import { caCaliforniaAmountKey, caScheduleCaAdditionKey } from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-ca-interest-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const { createOwnerFiling } = await import("../../src/mastra/db/filings");
const { recordFacts, listFactsByKeys } = await import("../../src/mastra/db/taxFacts");
const { recordDecision } = await import("../../src/mastra/db/aiDecisions");
const { getCaseState } = await import("../../src/mastra/tools/core/caseState");
const { recordTaxFacts } = await import("../../src/mastra/tools/core/taxFacts");
const { ingest1099Div, ingest1099Int } =
  await import("../../src/mastra/tools/ingest/ingest1099Forms");

const base = await loadScenario("nildra");
const year = base.taxYear;
const payer = { name: "Harbor", tin: "00-0000001" };
const addition = caScheduleCaAdditionKey("2b");
const portion = caCaliforniaAmountKey("2b");
const fact = (key: string, value: unknown, category = "state_local_tax") => ({
  key,
  value,
  category,
  sourceNote: "Synthetic statement and confirmation",
});

async function filing(userId: string) {
  const scope = { userId, filingId: crypto.randomUUID() };
  await createOwnerFiling({ ...scope, taxYear: year });
  await recordFacts(
    scope,
    base.facts.map((row) => ({
      ...row,
      ...scope,
      id: crypto.randomUUID(),
      sourceNote: row.sourceNote ?? undefined,
    })),
  );
  for (const row of base.decisions) {
    await recordDecision(scope, {
      ...scope,
      id: crypto.randomUUID(),
      taxYear: year,
      decisionKey: row.decisionKey,
      decision: row.decision,
      rationale: row.rationale,
      supportingFactKeys: row.supportingFactKeys,
      confidence: row.confidence,
    });
  }
  const context = {
    requestContext: new RequestContext<CadeRequestContext>([
      ["userId", userId],
      ["userEmail", userId + "@example.test"],
    ]),
  };
  const call = (tool: unknown, args: object = {}) =>
    (
      tool as { execute: (input: unknown, ctx: unknown) => Promise<Record<string, unknown>> }
    ).execute({ year, ...args }, context);
  const pending = async () => {
    const state = await call(getCaseState);
    return (state.pendingFacts as string[]).filter((key) => key === addition || key === portion);
  };
  const answer = (...facts: ReturnType<typeof fact>[]) => call(recordTaxFacts, { facts });
  return { call, scope, pending, answer };
}

describe("a single California answer across all interest statements", () => {
  it("stores numeric C and E answers against the net total in just this filing", async () => {
    const first = await filing("bond-holder");
    const second = await filing("other-holder");
    const statement = { payer, box8: 15_500, box13: 500 };
    await first.call(ingest1099Int, statement);
    await first.call(ingest1099Div, { payer, box12: 5000 });
    await second.call(ingest1099Int, { payer, box8: 7000 });
    expect(await first.pending()).toEqual([addition]);
    await first.answer(fact(addition, 8000));
    expect(await first.pending()).toEqual([portion]);
    await first.answer(fact(portion, 5000));
    expect(await first.pending()).toEqual([]);
    expect(await second.pending()).toEqual([addition]);
    await first.call(ingest1099Int, statement);
    expect(await first.pending()).toEqual([]);
    await first.call(ingest1099Int, { ...statement, box1: 1000 });
    expect(await first.pending()).toEqual([]);
    const saved = await listFactsByKeys(first.scope, year, [addition, portion]);
    expect(saved.find((row) => row.key === addition)?.value).toEqual({
      amount: 8000,
      taxExemptInterest: 20_000,
    });
    expect(saved.find((row) => row.key === portion)?.value).toEqual({
      amount: 5000,
      taxExemptInterest: 20_000,
      addition: 8000,
    });
  });

  it("keeps a confirmed answer on the same net interest and retires a changed fund", async () => {
    const { call, answer, pending } = await filing("net-bond-holder");
    await call(ingest1099Int, { payer, box8: 20_000 });
    await call(ingest1099Div, { payer, box12: 1000 });
    await answer(fact(addition, 0));
    await call(ingest1099Int, { payer, box8: 20_500, box13: 500 });
    expect(await pending()).toEqual([]);
    await call(ingest1099Div, { payer, box12: 2000 });
    expect(await pending()).toEqual([addition]);
  });

  it("asks again after a direct edit even if both amounts still fit, and takes both together", async () => {
    const { answer, call, pending } = await filing("corrected-bonds");
    const { factKey } = await call(ingest1099Int, { payer, box8: 20_000 });
    await answer(fact(addition, 8000), fact(portion, 5000));
    expect(await pending()).toEqual([]);
    await answer(
      fact(String(factKey), { payerName: payer.name, box8: 15_000 }, "investment_income"),
    );
    expect(await pending()).toEqual([addition]);
    await answer(fact(addition, 8000));
    expect(await pending()).toEqual([portion]);
    await answer(fact(portion, 0));
    expect(await pending()).toEqual([]);
    await call(ingest1099Int, { payer, box8: 5000 });
    expect(await pending()).toEqual([addition]);
    await answer(fact(addition, 0));
    expect(await pending()).toEqual([]);
  });
});
