/*
 * A return with every answer in that the engine could not figure: Home, Overview and the
 * inspector must not show it as ready for review, and a PDF filled from it says so.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { stampedPages } from "../../cade/tests/integration/stampedPages";
import { loadScenario } from "../../engine/tests/scenarios/index";
import { draftFilename } from "../src/core/draftStatus";
import { handleEngineRequest } from "../src/engine/engine.worker";
import { returnStatus } from "../src/ui/format";

const BLANK_1040 = resolve(__dirname, "../../sources/2025/forms/federal/1040/blank.pdf");

async function summaryOf(name: string, dropAnswers = false) {
  const { taxYear, facts, decisions } = await loadScenario(name);
  const response = await handleEngineRequest({
    id: 1,
    type: "evaluate",
    inputs: {
      filing: { id: name, taxYear },
      facts: dropAnswers ? [] : facts,
      decisions: dropAnswers ? [] : decisions,
    },
  });
  if (!response.ok || response.type !== "evaluate") throw new Error("evaluate failed");
  return response.summary;
}

/* Whether each page of Form 1040, filled from the return evaluated last, has the stamp. */
async function stampedPagesOf1040(): Promise<boolean[]> {
  const response = await handleEngineRequest({
    id: 2,
    type: "renderForm",
    formId: "form-1040",
    blankPdfBytes: new Uint8Array(readFileSync(BLANK_1040)),
  });
  if (!response.ok || response.type !== "renderForm") throw new Error("render failed");
  return stampedPages(response.pdfBytes);
}

describe("a return the engine could not figure", () => {
  it("is unfinished, not ready for review, and names why", async () => {
    const summary = await summaryOf("nesta");
    expect(summary).toMatchObject({
      readyToFile: false,
      pendingFactCount: 0,
      pendingDecisionCount: 0,
      notHandled: [{ reason: expect.stringContaining("uncollected social security tax") }],
    });
    expect(returnStatus(summary)).toBe("Unfinished");
    expect(draftFilename(summary, "form-1040")).toBe("2025-form-1040-unfinished.pdf");
    expect(await stampedPagesOf1040()).toEqual([true, true]);
  }, 30_000);
});

describe("other returns", () => {
  it("are ready for review with every answer in and a result, with no mark on the PDF", async () => {
    const summary = await summaryOf("alex");
    expect(summary.notHandled).toEqual([]);
    expect(returnStatus(summary)).toBe("Ready for review");
    expect(draftFilename(summary, "form-1040")).toBe("2025-form-1040.pdf");
    expect(await stampedPagesOf1040()).toEqual([false, false]);
  }, 30_000);

  it("are in progress while an answer is missing, and before the first calculation", async () => {
    const summary = await summaryOf("alex", true);
    expect(summary.notHandled).toEqual([]);
    expect(returnStatus(summary)).toBe("In progress");
    expect(returnStatus(null)).toBe("In progress");
  }, 30_000);
});
