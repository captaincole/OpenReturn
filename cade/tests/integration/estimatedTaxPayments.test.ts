/*
 * The federal estimated tax payments from record-tax-facts to the refund, over
 * a real app.db in a temp file. Wren's return has none of them, so every
 * dollar of a payment is a dollar of refund.
 */

import { RequestContext } from "@mastra/core/request-context";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-estimated-tax-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const filings = await import("../../src/mastra/db/filings");
const { recordFacts } = await import("../../src/mastra/db/taxFacts");
const { recordDecision } = await import("../../src/mastra/db/aiDecisions");
const { getCaseState } = await import("../../src/mastra/tools/core/caseState");
const { generateTaxDocuments } = await import("../../src/mastra/tools/core/generateTaxDocuments");
const { recordTaxFacts } = await import("../../src/mastra/tools/core/taxFacts");

const wren = await loadScenario("wren");
const YEAR = wren.taxYear;
const Q1 = "estimated_tax.payment.q1";

type Fact = { category: string; key: string; value: unknown; corrects?: boolean };

const payment = (slug: string, value: unknown, corrects?: boolean): Fact => ({
  category: "estimated_payments",
  key: `estimated_tax.payment.${slug}`,
  value,
  corrects,
});

/* Each test has its own filing. */
let userId = "";
let filingId = "";
let count = 0;

const call = (tool: unknown, input: unknown) =>
  (tool as { execute: (input: unknown, context: unknown) => Promise<any> }).execute(input, {
    requestContext: new RequestContext<CadeRequestContext>([
      ["userId", userId],
      ["userEmail", "wren@example.test"],
    ]),
  });
const record = (...facts: Fact[]) =>
  call(recordTaxFacts, {
    year: YEAR,
    facts: facts.map((fact) => ({ ...fact, sourceNote: "test" })),
  });
const caseState = () => call(getCaseState, { year: YEAR });
const refund = async () => (await caseState()).money?.federalRefund;

/* A fact as an earlier version of the tool saved it, with no check. */
const save = (facts: Fact[]) =>
  recordFacts(
    { userId, filingId },
    facts.map(({ category, key, value }) => {
      const id = crypto.randomUUID();
      return { id, userId, filingId, taxYear: YEAR, category, key, value };
    }),
  );

let without = 0;
beforeEach(async () => {
  userId = `owner-${(count += 1)}`;
  filingId = crypto.randomUUID();
  await filings.createOwnerFiling({ filingId, userId, taxYear: YEAR });
  await save(wren.facts);
  for (const row of wren.decisions) {
    await recordDecision(
      { userId, filingId },
      {
        id: crypto.randomUUID(),
        userId,
        filingId,
        taxYear: YEAR,
        decisionKey: row.decisionKey,
        decision: row.decision,
        rationale: row.rationale,
        supportingFactKeys: [],
        confidence: "high",
      },
    );
  }
  without = await refund();
});

describe("recorded estimated tax payments", () => {
  it("add each payment, the applied overpayment and the extension payment to the refund", async () => {
    await record(
      payment("q1", { date: "2025-04-15", amount: 1000 }),
      payment("q4", { date: "2026-01-15", amount: 1000 }),
      payment("other-quarters", 2000),
      { ...payment("", 300), key: "estimated_tax.prior_year_overpayment_applied" },
      { ...payment("", 200), key: "estimated_tax.extension_payment" },
    );
    expect(await refund()).toBe(without + 4500);
  });

  it.each([700, 1000])(
    "the spouse's %d on the same day under the same key is refused: one of the two would be lost",
    async (amount) => {
      await record(payment("q1", { date: "2025-04-15", amount: 1000 }));
      const spouse = record(payment("q1", { date: "2025-04-15", amount }));
      await expect(spouse).rejects.toThrow(/^Nothing was recorded.*key of its own/);
      await record(payment("q1-spouse", { date: "2025-04-15", amount }));
      expect(await refund()).toBe(without + 1000 + amount);
    },
  );

  it("a payment is corrected, or takes its day, in the one call the refusal names", async () => {
    await record(payment("q1", 1000));
    const corrected = { date: "2025-04-14", amount: 1100 };
    await expect(record(payment("q1", corrected))).rejects.toThrow(/\$1000.*corrects: true/);
    await record(payment("q1", corrected, true));
    expect(await refund()).toBe(without + 1100);
    await record(payment("q1", 0));
    expect(await refund()).toBe(without);
  });

  it("a correction under a key that holds nothing is refused: it would count beside the first", async () => {
    await record(payment("april", 1000));
    await expect(record(payment("q1", 1100, true))).rejects.toThrow(/holds nothing to correct/);
    expect(await refund()).toBe(without + 1000);
  });

  it("the year's total and the payments in it never count together", async () => {
    const quarters = ["q1", "q2", "q3", "q4"].map((slug) => payment(slug, 1000));
    await record(payment("total", 4000));
    await expect(record(...quarters)).rejects.toThrow(/count twice: .*total.*q1.*record 0/);
    await record(payment("total", 0), ...quarters);
    expect(await refund()).toBe(without + 4000);
    await expect(record(payment("total", 4000))).rejects.toThrow(/count twice/);
  });

  it.each([
    ["the same key", "q1"],
    ["the total", "total"],
  ])("two calls sent at once see each other: %s", async (_, slug) => {
    const sent = [record(payment("q1", 1000)), record(payment(slug, 700))];
    const results = await Promise.allSettled(sent);
    expect(results.map((result) => result.status)).toEqual(["fulfilled", "rejected"]);
    expect(await refund()).toBe(without + 1000);
  });
});

describe("a payment saved before the tool checked it", () => {
  it("counts when it is a plain number", async () => {
    await save([payment("q1", 1000)]);
    expect(await refund()).toBe(without + 1000);
  });

  it.each(["1,000", { date: "2025-04-15" }])("%j is asked again", async (value) => {
    await save([payment("q1", value)]);
    const state = await caseState();
    expect(state).toMatchObject({ readyToFile: false, pendingFacts: [Q1], money: null });
    const documents = await call(generateTaxDocuments, { year: YEAR });
    expect(documents).toMatchObject({ status: "pending_inputs", pendingFacts: [Q1] });

    await record(payment("q1", { date: "2025-04-15", amount: 1000 }));
    expect(await refund()).toBe(without + 1000);
  });
});
