/*
 * Cade's own tools in the real page, called as the turn loop calls them, with no model. The
 * unit tests run in Node, so only this test finds a tool that needs something a WebView does
 * not have (a Node global, a stubbed module).
 */
import { browser, expect } from "@wdio/globals";
import { invoke, openApp } from "../support/app.ts";

interface Outcome {
  value?: Record<string, unknown>;
  error?: string;
}

/* The debug page loads its modules from the dev server, so this is the app's own instance. */
function callTool(name: string, input: unknown, filing: { id: string; ownerId: string }) {
  return browser.executeAsync(
    (toolName, toolInput, { id, ownerId }, done: (outcome?: Outcome) => void) => {
      void (async () => {
        const modulePath = "/src/core/cade.ts";
        const { cadeAgent } = await import(modulePath);
        const { registry } = cadeAgent("return", null, "e2e");
        const tool = registry.getTool(toolName);
        const ctx = { userId: ownerId, filingId: id, taxYear: 2025 };
        done({ value: await tool.execute(tool.inputSchema.parse(toolInput), ctx) });
      })().catch((err: unknown) => done({ error: String(err) }));
    },
    name,
    input,
    filing,
  ) as Promise<Outcome>;
}

/* Calls the app's own store (core/filingStore.ts) in the page. */
function callStore(method: "seedAlexDemoFiling" | "deleteFiling", ...args: string[]) {
  return browser.executeAsync(
    (name: string, values: string[], done: (value: unknown) => void) => {
      void (async () => {
        const storePath = "/src/core/filingStore.ts";
        const kernelPath = "/src/kernel/tauriKernel.ts";
        const { FilingStore } = await import(storePath);
        const { createTauriKernel } = await import(kernelPath);
        done(await new FilingStore(createTauriKernel())[name](...values));
      })().catch((err: unknown) => done({ error: String(err) }));
    },
    method,
    args,
  );
}

const rows = (sql: string, params: string[]) =>
  invoke<Record<string, unknown>[]>("db_query", { sql, params });

describe("Cade's tools in the page", () => {
  let filing = { id: "", ownerId: "" };

  /* A demo return of its own: no other test changes its answers, and it is gone at the end. */
  before(async () => {
    await openApp();
    filing = (await callStore("seedAlexDemoFiling")) as typeof filing;
    expect(filing.id).toBeTruthy();
  });
  after(() => callStore("deleteFiling", filing.id));

  it("records a decision and puts it in line for its review", async () => {
    const outcome = await callTool(
      "record-ai-decision",
      {
        year: 2025,
        decisionKey: "decisions.e2e.probe",
        decision: true,
        rationale: "A test of the tool.",
        supportingFactKeys: [],
        confidence: "high",
        sourceNote: "e2e",
      },
      filing,
    );
    expect(outcome).toMatchObject({ value: { recorded: true, verdict: "pending" } });
    /* No judge model is connected in this run, so the review waits for one. */
    const verdict = async () =>
      (
        await rows("SELECT verdict FROM ai_decisions WHERE filing_id = ? AND decision_key = ?", [
          filing.id,
          "decisions.e2e.probe",
        ])
      )[0].verdict;
    await browser.waitUntil(async () => (await verdict()) !== "pending", { timeout: 60_000 });
  });

  it("makes the tax documents of a finished return", async () => {
    const outcome = await callTool("generate-tax-documents", { year: 2025 }, filing);
    expect(outcome).toMatchObject({
      value: {
        federalRefundOrOwed: { kind: "refund", amount: 585 },
        stateRefundOrOwed: { kind: "owed", amount: 3 },
      },
    });
    const made = await rows(
      "SELECT filename FROM user_documents WHERE filing_id = ? AND category = 'drafts'",
      [filing.id],
    );
    expect(made.length).toBeGreaterThan(2);
  });
});
