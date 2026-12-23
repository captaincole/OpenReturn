import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

/*
 * Grounding with REDACT_IDS on: Canon's judges are shown tokens, and what they
 * answer is stored and shown on the return page with the numbers put back.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-grounding-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.REDACT_IDS = "1";
delete process.env.DECISION_REVIEW;

const sent: string[] = [];
vi.mock("../../src/mastra/canon/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/mastra/canon/client")>()),
  groundCanon: async (input: unknown) => {
    sent.push(JSON.stringify(input));
    const [token] = /\[SSN-\d+\]/.exec(sent.at(-1)!) ?? [];
    return {
      status: "ok",
      verdict: "needs_more_facts",
      reason: `The spouse with SSN ${token} is claimed. [EIN-9] is unknown.`,
      whatsMissing: `Proof that ${token} is the spouse's SSN`,
      citations: [],
      riskTier: "low",
      iterationCount: 1,
      log: { steps: [] },
    };
  },
}));

const { Mastra } = await import("@mastra/core");
const { createStorage } = await import("../../src/mastra/server/storage");
const { getAppDb } = await import("../../src/mastra/db/appDb");
const { createOwnerFiling } = await import("../../src/mastra/db/filings");
const { recordDecision } = await import("../../src/mastra/db/aiDecisions");
const { reviewDecision, reviewDecisionWorkflow } =
  await import("../../src/mastra/workflows/reviewDecision");

const SPOUSE = "666-65-4321";

describe("a grounded decision that names an ID", () => {
  it("sends Canon the token and stores its answer with the number", async () => {
    const scope = { userId: "owner", filingId: crypto.randomUUID() };
    new Mastra({
      workflows: { reviewDecision: reviewDecisionWorkflow },
      storage: await createStorage(),
      logger: false,
    });
    await createOwnerFiling({ ...scope, taxYear: 2025 });
    const id = crypto.randomUUID();
    await recordDecision(scope, {
      id,
      ...scope,
      taxYear: 2025,
      decisionKey: "decisions.filing_status",
      decision: "married_filing_jointly",
      rationale: `Married to the spouse with SSN ${SPOUSE}.`,
      supportingFactKeys: [],
      confidence: "high",
    } as never);
    await reviewDecision(scope, id);

    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("[SSN-1]");
    expect(sent[0]).not.toContain(SPOUSE);

    const rows = async (sql: string) => JSON.stringify((await getAppDb().execute(sql)).rows);
    const verdict = await rows("SELECT verdict_reason FROM ai_decisions");
    /* A token the filing never issued stays as Canon wrote it. */
    expect(verdict).toContain(`The spouse with SSN ${SPOUSE} is claimed. [EIN-9] is unknown.`);
    expect(await rows("SELECT context FROM open_questions")).toContain(SPOUSE);
    expect(await rows("SELECT * FROM review_run_steps")).not.toContain("[SSN-");
  });
});
