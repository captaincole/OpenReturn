import { RequestContext } from "@mastra/core/request-context";
import { PRIOR_YEAR_RETURN_KEYS } from "@openreturn/engine/facts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

const tempDir = mkdtempSync(join(tmpdir(), "openreturn-prior-year-tools-"));
process.env.APP_DB_PATH = join(tempDir, "app.db");
process.env.DECISION_REVIEW = "off";

const { getAppDb, ensureAppSchema } = await import("../../../../src/mastra/db/appDb");
const { listDecisions } = await import("../../../../src/mastra/db/aiDecisions");
const { createOwnerFiling } = await import("../../../../src/mastra/db/filings");
const { createPriorYearRun, completePriorYearRun } =
  await import("../../../../src/mastra/db/priorYearIngestRuns");
const { listFacts, recordFacts } = await import("../../../../src/mastra/db/taxFacts");
const { confirmPriorYearCarryforward, getPriorYearSummary } =
  await import("../../../../src/mastra/tools/ingest/priorYearTools");

const USER_ID = "user-prior-year-test";
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", USER_ID],
    ["userEmail", "tester@example.com"],
  ]),
};

type ExecFn = { execute: (input: unknown, ctx: unknown) => Promise<unknown> };

const runSummary = () =>
  (getPriorYearSummary as unknown as ExecFn).execute({ year: 2025 }, context);
const runConfirm = (input: Record<string, unknown>) =>
  (confirmPriorYearCarryforward as unknown as ExecFn).execute({ year: 2025, ...input }, context);

describe("prior-year Cade tools", () => {
  let filingId = "";

  beforeAll(async () => {
    await ensureAppSchema();
    await getAppDb().execute({
      sql: `INSERT INTO users (id, email, display_name) VALUES (?, ?, ?)`,
      args: [USER_ID, "tester@example.com", "Test User"],
    });
    filingId = "filing-prior-year-test";
    await createOwnerFiling({ filingId, userId: USER_ID, taxYear: 2025 });
  });

  afterAll(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("rejects confirm-prior-year-carryforward before a prior-year return is ingested", async () => {
    await expect(runConfirm({ fields: ["filing_status"] })).rejects.toThrow(
      /No prior-year Form 1040/,
    );
  });

  it("returns the consolidated workpaper and latest run from get-prior-year-summary", async () => {
    const scope = { userId: USER_ID, filingId };
    await recordFacts(scope, [
      {
        id: crypto.randomUUID(),
        userId: USER_ID,
        filingId,
        taxYear: 2025,
        category: "prior_year_return",
        key: PRIOR_YEAR_RETURN_KEYS.form1040,
        value: {
          returnYear: 2024,
          filingStatus: "married_filing_jointly",
          itemized: false,
          taxpayer: { firstName: "Xavier", lastName: "Becerra", occupation: "Cabinet Secretary" },
          spouse: { firstName: "Carolina", lastName: "Reyes", occupation: "Physician" },
          address: { street: "123 Old St", city: "Sacramento", state: "CA", zip: "95814" },
          dependents: [{ firstName: "Maya", lastName: "Becerra", relationship: "Daughter" }],
          lines: { line11: 481105, line22: 116022, line24: 116022, line36: 13661 },
        },
        sourceNote: "2024 Form 1040 (p. 1-2)",
      },
      /* Simulate taxpayer moved in 2025 (already recorded from a 2025 W-2). */
      {
        id: crypto.randomUUID(),
        userId: USER_ID,
        filingId,
        taxYear: 2025,
        category: "identity",
        key: "identity.address.street",
        value: "999 New Ave",
        sourceNote: "2025 W-2 box f",
      },
    ]);

    const runId = await createPriorYearRun(scope, {
      documentId: "doc-1",
      filename: "becerra-2024.pdf",
    });
    await completePriorYearRun(scope, runId, {
      formsDetected: ["Form 1040"],
      factsWritten: [PRIOR_YEAR_RETURN_KEYS.form1040],
      warnings: [],
      durationMs: 1234,
    });

    const summary = (await runSummary()) as {
      workpaper: {
        hasPriorYearReturn: boolean;
        headline: { federalAgi: number; federalOverpaymentApplied: number };
        carryforwardCandidates: Array<{ field: string; status: string }>;
      };
      latestRun: { id: string; status: string; filename: string };
    };

    expect(summary.workpaper.hasPriorYearReturn).toBe(true);
    expect(summary.workpaper.headline.federalAgi).toBe(481105);
    expect(summary.workpaper.headline.federalOverpaymentApplied).toBe(13661);
    const addrCand = summary.workpaper.carryforwardCandidates.find(
      (cand) => cand.field === "address",
    );
    expect(addrCand?.status).toBe("changed_in_current");
    expect(summary.latestRun.id).toBe(runId);
    expect(summary.latestRun.status).toBe("completed");
  });

  it("confirms unchanged fields without overwriting already-recorded 2025 facts", async () => {
    const result = (await runConfirm({
      fields: ["filing_status", "address", "taxpayer_occupation", "dependents"],
    })) as {
      recorded: string[];
      skipped: Array<{ key: string; reason: string }>;
    };

    expect(result.recorded).toContain("decisions.scope.filing_status");
    expect(result.recorded).toContain("identity.occupation");
    expect(result.recorded).toContain("identity.address.city");
    expect(result.recorded).toContain("dependent.maya-becerra");
    /* 2025 street address was already recorded and MUST NOT be overwritten. */
    expect(result.recorded).not.toContain("identity.address.street");
    expect(result.skipped).toContainEqual({
      key: "identity.address.street",
      reason: "already recorded for current year",
    });

    const scope = { userId: USER_ID, filingId };
    const facts = await listFacts(scope, { filingId });
    const street = facts.find((fact) => fact.key === "identity.address.street");
    expect(street?.value).toBe("999 New Ave");

    const decisions = await listDecisions(scope, { filingId });
    expect(
      decisions.find((dec) => dec.decisionKey === "decisions.scope.filing_status")?.decision,
    ).toBe("married_filing_jointly");
  });
});
