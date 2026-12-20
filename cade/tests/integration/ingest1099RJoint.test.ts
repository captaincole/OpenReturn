/*
 * Two spouses' Forms 1099-R from one payer, through the tool, a real app.db (a
 * temp file) and the engine. The forms match: same payer, code 7, $5,000 gross
 * and taxable, $500 withheld, no account number. On a joint return both reach
 * Form 1040: "On a joint return, you and your spouse report your combined
 * income" (irs-pub-17-2025::sec::married-filing-jointly::b01); box 1 goes on
 * line 4a or 5a (irs-1040-inst-2025::sec::lines-5a-and-5b::b01), and "Include
 * on line 25b any federal income tax withheld on your Form(s) 1099-R"
 * (irs-1040-inst-2025::sec::line-25b-form-s-1099::b01).
 */

import { RequestContext } from "@mastra/core/request-context";
import type { EvaluatedScenario } from "@openreturn/engine";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-1099r-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const decisions = await import("../../src/mastra/db/aiDecisions");
const { loadAndEvaluateScenario } = await import("../../src/mastra/loadScenario");
const { ingest1099R } = await import("../../src/mastra/tools/ingest/ingest1099R");

/* A made-up couple filing jointly, with no Form 1099-R of their own. */
const base = await loadScenario("vilnar");
const YEAR = base.taxYear;

interface Filing {
  scope: { userId: string; filingId: string };
  context: { requestContext: RequestContext<CadeRequestContext> };
}

async function jointFiling(userId: string): Promise<Filing> {
  const scope = { userId, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
  await taxFacts.recordFacts(
    scope,
    base.facts.map((fact) => ({
      id: crypto.randomUUID(),
      userId,
      filingId: scope.filingId,
      taxYear: YEAR,
      category: fact.category,
      key: fact.key,
      value: fact.value,
      sourceNote: fact.sourceNote ?? undefined,
    })),
  );
  for (const row of base.decisions) {
    await decisions.recordDecision(scope, {
      userId,
      filingId: scope.filingId,
      taxYear: YEAR,
      id: crypto.randomUUID(),
      decisionKey: row.decisionKey,
      decision: row.decision,
      rationale: row.rationale,
      supportingFactKeys: row.supportingFactKeys,
      confidence: row.confidence,
    });
  }
  const requestContext = new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", `${userId}@example.test`],
  ]);
  return { scope, context: { requestContext } };
}

interface Form {
  owner: "taxpayer" | "spouse";
  gross: number;
  withheld: number;
  ira: boolean;
  distributionId?: string;
}

const ingest = (filing: Filing, form: Form) =>
  (
    ingest1099R.execute as (
      input: unknown,
      context: unknown,
    ) => Promise<{ factKey: string; distributionId: string }>
  )(
    {
      year: YEAR,
      payer: { name: "Example Retirement Plan", tin: "00-0000001" },
      owner: form.owner,
      distributionId: form.distributionId,
      boxes: {
        box1: form.gross,
        box2a: form.gross,
        box4: form.withheld,
        box7: "7",
        box7IraSepSimple: form.ira,
      },
      sourceNote: "test",
    },
    filing.context,
  );

const evaluate = (filing: Filing) =>
  loadAndEvaluateScenario(filing.scope, { id: filing.scope.filingId, taxYear: YEAR });

function line(scenario: EvaluatedScenario, id: string): unknown {
  const field = scenario.forms
    .get("form-1040")
    ?.fields.find((each) => each.fieldId === `form-1040.line.${id}`);
  return field?.result.ok ? field.result.value : undefined;
}

describe("two spouses' matching Forms 1099-R from one payer", () => {
  it("keep both pensions: $10,000 on line 5b and $1,000 on line 25b", async () => {
    const filing = await jointFiling("pension-couple");
    const before = await evaluate(filing);
    expect([line(before, "5b"), line(before, "25b")]).toEqual([undefined, undefined]);

    const taxpayer = await ingest(filing, {
      owner: "taxpayer",
      gross: 5000,
      withheld: 500,
      ira: false,
    });
    const spouse = await ingest(filing, {
      owner: "spouse",
      gross: 5000,
      withheld: 500,
      ira: false,
    });
    expect(spouse.factKey).not.toBe(taxpayer.factKey);

    const after = await evaluate(filing);
    expect(line(after, "5a")).toBe(10000);
    expect(line(after, "5b")).toBe(10000);
    expect(line(after, "25b")).toBe(1000);

    /* A corrected spouse's form, under the id the call returned, replaces only that form. */
    await sleep(5);
    await ingest(filing, {
      owner: "spouse",
      gross: 6000,
      withheld: 600,
      ira: false,
      distributionId: spouse.distributionId,
    });
    const corrected = await evaluate(filing);
    expect(line(corrected, "5b")).toBe(11000);
    expect(line(corrected, "25b")).toBe(1100);
  });

  it("keep both IRA distributions: $10,000 on line 4b and $1,000 on line 25b", async () => {
    const filing = await jointFiling("ira-couple");
    await ingest(filing, { owner: "taxpayer", gross: 5000, withheld: 500, ira: true });
    await ingest(filing, { owner: "spouse", gross: 5000, withheld: 500, ira: true });
    const after = await evaluate(filing);
    expect(line(after, "4b")).toBe(10000);
    expect(line(after, "25b")).toBe(1000);
  });
});
