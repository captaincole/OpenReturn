import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { followReadHere } from "../../../../src/mastra/redact/setting";

/*
 * The last check before Canon, for an Ask turn and for a review. The matcher is made to
 * find nothing, the way a fault in it would, and the value is one that is on file: Canon
 * must not be called.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-canon-gate-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

vi.mock("../../../../src/mastra/redact/find", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/mastra/redact/find")>()),
  findAllIds: () => [],
  maskIds: (texts: string[]) => ({ texts, restore: (text: string) => text }),
}));
const canon = vi.fn();
vi.mock("../../../../src/mastra/canon/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/mastra/canon/client")>()),
  askCanon: canon,
  groundCanon: canon,
}));

const { Mastra } = await import("@mastra/core");
const filings = await import("../../../../src/mastra/db/filings");
const { tokenFor } = await import("../../../../src/mastra/db/idVault");
const threads = await import("../../../../src/mastra/db/askThreads");
const decisions = await import("../../../../src/mastra/db/aiDecisions");
const { askTurnWorkflow } = await import("../../../../src/mastra/workflows/askTurn");
const { reviewDecision, reviewDecisionWorkflow } =
  await import("../../../../src/mastra/workflows/reviewDecision");

const userId = "owner";
const scope = { userId, filingId: crypto.randomUUID() };

beforeAll(async () => {
  new Mastra({ workflows: { askTurn: askTurnWorkflow, reviewDecision: reviewDecisionWorkflow } });
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  await tokenFor(scope, "NAME", "Okonedo");
  await tokenFor(scope, "NAME", "Adeyemi");
});
beforeEach(() => {
  followReadHere(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  canon.mockReset();
});
afterAll(() => {
  followReadHere(false);
  vi.restoreAllMocks();
});

const TEXT = "Can Okonedo Adeyemi deduct the home office?";

describe("a value on file that the matcher missed", () => {
  it("is not sent with a question", async () => {
    const { threadId, turnId } = await threads.createAskThread(userId, TEXT, ["federal"]);
    const run = await askTurnWorkflow.createRun({ resourceId: userId });
    await run.start({ inputData: { userId, threadId, turnId } });
    const turn = (await threads.getAskThread(userId, threadId))?.turns[0];
    expect(turn).toMatchObject({ status: "failed" });
    expect(turn?.error).toMatch(/nothing was sent.*\(1 found\)/);
    expect(canon).not.toHaveBeenCalled();
  });

  it("is not sent with a decision", async () => {
    const id = crypto.randomUUID();
    await decisions.recordDecision(scope, {
      id,
      userId,
      filingId: scope.filingId,
      taxYear: 2025,
      decisionKey: "decisions.home_office.eligible",
      decision: true,
      rationale: TEXT,
      supportingFactKeys: [],
      confidence: "high",
    });
    await reviewDecision(scope, id).catch(() => undefined);
    expect(canon).not.toHaveBeenCalled();
    expect((await decisions.getDecisionById(scope, id))?.verdict).not.toBe("accurate");
  });
});
