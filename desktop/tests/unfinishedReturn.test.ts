/*
 * A return with every answer in that the engine could not figure: Home, Overview and the
 * inspector must not show it as ready for review, and a PDF filled from it says so.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { stampedPages } from "../../cade/tests/integration/stampedPages";
import { loadScenario } from "../../engine/tests/scenarios/index";
import { handleEngineRequest } from "../src/engine/engine.worker";
import { returnStatus } from "../src/ui/format";

const BLANK_1040 = resolve(__dirname, "../../sources/2025/forms/federal/1040/blank.pdf");

async function inputsOf(name: string) {
  const { taxYear, facts, decisions } = await loadScenario(name);
  return { filing: { id: name, taxYear }, facts, decisions };
}
type Inputs = Awaited<ReturnType<typeof inputsOf>>;

async function summaryOf(inputs: Inputs) {
  const response = await handleEngineRequest({ id: 1, type: "evaluate", inputs });
  if (!response.ok || response.type !== "evaluate") throw new Error("evaluate failed");
  return response.summary;
}

/* Form 1040 of the return, and whether each page has the stamp. */
async function filled1040(inputs: Inputs) {
  const blanks = [{ formId: "form-1040", pdfBytes: new Uint8Array(readFileSync(BLANK_1040)) }];
  const response = await handleEngineRequest({ id: 2, type: "fillForms", inputs, blanks });
  if (!response.ok || response.type !== "fillForms") throw new Error("fill failed");
  const [{ unfinished, pdfBytes }] = response.forms;
  return { unfinished, stamped: await stampedPages(pdfBytes) };
}

describe("a return the engine could not figure", () => {
  it("is unfinished, not ready for review, and names why", async () => {
    const inputs = await inputsOf("nesta");
    const summary = await summaryOf(inputs);
    expect(summary).toMatchObject({
      readyToFile: false,
      pendingFactCount: 0,
      pendingDecisionCount: 0,
      notHandled: [{ reason: expect.stringContaining("uncollected social security tax") }],
    });
    expect(returnStatus(summary)).toBe("Unfinished");
    expect(await filled1040(inputs)).toEqual({ unfinished: true, stamped: [true, true] });
  }, 30_000);
});

describe("other returns", () => {
  it("are ready for review with every answer in and a result, with no mark on the PDF", async () => {
    const inputs = await inputsOf("alex");
    const summary = await summaryOf(inputs);
    expect(summary.notHandled).toEqual([]);
    expect(returnStatus(summary)).toBe("Ready for review");
    expect(await filled1040(inputs)).toEqual({ unfinished: false, stamped: [false, false] });
  }, 30_000);

  it("are in progress while an answer is missing, and before the first calculation", async () => {
    const summary = await summaryOf({ ...(await inputsOf("alex")), facts: [], decisions: [] });
    expect(summary.notHandled).toEqual([]);
    expect(returnStatus(summary)).toBe("In progress");
    expect(returnStatus(null)).toBe("In progress");
  }, 30_000);
});
