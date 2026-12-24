/*
 * The hand-off over a real app.db (a temp file) and the real blank PDFs: a
 * return the engine figured, and one it could not, with nothing left to ask.
 */

import { RequestContext } from "@mastra/core/request-context";
import { isK1FactKey, type SCorporationK1FactValue } from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { formDir } from "@openreturn/sources";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";
import { stampedPages } from "./stampedPages";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-documents-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

/* The server reads its own copy of the blank PDFs (sources:sync); this test reads the source. */
vi.mock("../../src/mastra/formAssets", () => ({
  loadBlankPdf: ({ relativeDir, taxYear }: { relativeDir: string; taxYear: number }) =>
    readFileSync(path.join(formDir(taxYear, relativeDir), "blank.pdf")),
}));

const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const decisions = await import("../../src/mastra/db/aiDecisions");
const { readBlob } = await import("../../src/mastra/db/blobStore");
const { listDocuments } = await import("../../src/mastra/db/userDocuments");
const { getCaseState } = await import("../../src/mastra/tools/core/caseState");
const { generateTaxDocuments } = await import("../../src/mastra/tools/core/generateTaxDocuments");

type Scenario = Awaited<ReturnType<typeof loadScenario>>;
type Output = Record<string, unknown> & { documents: Array<{ filename: string }> };

/* A filing with the scenario's facts and decisions, and Cade's two tools over it. */
async function filingOf({ name, taxYear, facts, decisions: decided }: Scenario) {
  const scope = { userId: `${name}-test`, filingId: crypto.randomUUID() };
  const row = { ...scope, taxYear };
  await filings.createOwnerFiling(row);
  await taxFacts.recordFacts(
    scope,
    facts.map(({ category, key, value, sourceNote }) => ({
      ...row,
      id: crypto.randomUUID(),
      category,
      key,
      value,
      sourceNote: sourceNote ?? undefined,
    })),
  );
  for (const { decisionKey, decision, rationale, supportingFactKeys, confidence } of decided) {
    await decisions.recordDecision(scope, {
      ...row,
      id: crypto.randomUUID(),
      decisionKey,
      decision,
      rationale,
      supportingFactKeys,
      confidence,
    });
  }
  const requestContext = new RequestContext<CadeRequestContext>([
    ["userId", scope.userId],
    ["userEmail", "owner@example.test"],
  ]);
  const call = (tool: unknown) =>
    (tool as { execute: (input: unknown, context: unknown) => Promise<Output> }).execute(
      { year: taxYear },
      { requestContext },
    );
  return {
    caseState: () => call(getCaseState),
    generate: () => call(generateTaxDocuments),
    drafts: () => listDocuments(scope, { category: "drafts", taxYear }),
  };
}

/* Lan's S corporation K-1 with a royalty in box 6, which has no route to a line. */
async function lanWithRoyalty(): Promise<Scenario> {
  const lan = await loadScenario("lan");
  const facts = lan.facts.map((fact) => {
    if (!isK1FactKey(fact.key)) return fact;
    const k1 = fact.value as SCorporationK1FactValue;
    return { ...fact, value: { ...k1, boxes: [...k1.boxes, { box: "6", amount: 900 }] } };
  });
  return { ...lan, facts };
}

const NOTHING_TO_ASK = { pendingDecisions: [], pendingFacts: [], pendingAssumptions: [] };

describe("a return the engine could not figure", () => {
  const NOT_HANDLED = [
    {
      fieldId: "schedule-e.1.line.41_total_income_or_loss",
      reason:
        "Malkier Fencing Academy, Inc. (S corporation K-1): royalties (box 6) has no route in the engine yet.",
    },
  ];
  let filing: Awaited<ReturnType<typeof filingOf>>;
  let result: Output;

  beforeAll(async () => {
    filing = await filingOf(await lanWithRoyalty());
    result = await filing.generate();
  }, 60_000);

  it("is not ready to file: get-case-state names the K-1 item and asks for nothing", async () => {
    const state = await filing.caseState();
    expect(state).toMatchObject({
      ...NOTHING_TO_ASK,
      readyToFile: false,
      notHandled: NOT_HANDLED,
      money: { federalAgi: null, federalTax: null, federalRefund: null, federalOwed: null },
    });
  });

  it("generates unfinished drafts for a CPA, and states no refund or amount owed", () => {
    expect(result).toMatchObject({
      ...NOTHING_TO_ASK,
      status: "unfinished",
      notHandled: NOT_HANDLED,
      federalRefundOrOwed: { kind: "unresolved", amount: null },
    });
    expect(result.markdownLinks).toContain("- [Form 1040 — 2025 (unfinished)](/documents/");
    expect(result.markdownLinks).toContain("- [Forms data (JSON) (unfinished)](/documents/");
  });

  it("marks every document of the run: a form with no blank line can leave the item out", async () => {
    const drafts = await filing.drafts();
    /* The forms and the forms-data file. */
    expect(drafts).toHaveLength(result.documents.length + 1);
    for (const draft of drafts) {
      expect(draft.filename).toMatch(/ — 2025 \(unfinished\)$/);
      expect(draft.metadata).toMatchObject({ unfinished: true });
      if (draft.mimeType !== "application/pdf") continue;
      expect(await stampedPages(await readBlob(draft.storagePath)), draft.filename).not.toContain(
        false,
      );
    }
  });
});

describe("a return the engine figured", () => {
  it("generates the forms with no mark", async () => {
    const filing = await filingOf(await loadScenario("alex"));
    expect(await filing.generate()).toMatchObject({
      ...NOTHING_TO_ASK,
      status: "ok",
      notHandled: [],
      federalRefundOrOwed: { kind: "refund", amount: 585 },
      documents: [{ filename: "Form 1040 — 2025" }, { filename: "Form 540 — 2025" }],
    });
    const drafts = await filing.drafts();
    expect(drafts.map((draft) => draft.metadata)).toEqual(
      drafts.map(() => expect.objectContaining({ unfinished: false })),
    );
  }, 60_000);
});
