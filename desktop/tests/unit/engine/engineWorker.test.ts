/*
 * Proof Test 1: Untouched @openreturn/engine runs cleanly inside our Worker handler,
 * evaluates the real `alex` 2025 scenario identically to golden expectations,
 * and fills real 2025 Form 1040 + CA Form 540 PDFs from sources/.
 */

import { promises as fs } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { alexScenario } from "../../../../engine/tests/scenarios/alex/index";
import { handleEngineRequest } from "../../../src/engine/engine.worker";
import { BrowserBuffer } from "../../../src/shims/bufferPolyfill";

const SOURCES_DIR = resolve(__dirname, "../../../../sources");

describe("Protected @openreturn/engine in isolated Worker mode", () => {
  it("evaluates the real Alex 2025 scenario", async () => {
    const evalRes = await handleEngineRequest({
      id: 1,
      type: "evaluate",
      inputs: {
        filing: { id: "alex-desktop-proof", taxYear: alexScenario.taxYear },
        facts: alexScenario.facts,
        decisions: alexScenario.decisions,
      },
    });

    if (!evalRes.ok) throw new Error(`evaluate failed: ${evalRes.error}`);
    if (evalRes.type !== "evaluate") throw new Error("expected evaluate response");

    const form1040 = evalRes.summary.forms.find((form) => form.formId === "form-1040");
    const form540 = evalRes.summary.forms.find((form) => form.formId === "form-540");
    expect(form1040?.required).toBe(true);
    expect(form540?.required).toBe(true);

    const getField = (fields: NonNullable<typeof form1040>["fields"], id: string) =>
      fields.find((field) => field.fieldId === id)?.value;

    /* Verify exact golden values from Alex scenario ($79,000 wages, $585 federal refund, $3 CA owed). */
    expect(getField(form1040!.fields, "form-1040.line.1a")).toBe(79000);
    expect(getField(form1040!.fields, "form-1040.line.34")).toBe(585);
    expect(getField(form540!.fields, "form-540.line.111_amount_you_owe")).toBe(3);
  }, 15_000);

  it("fills the real 2025 PDFs of the return that the request names", async () => {
    const inputs = {
      filing: { id: "alex", taxYear: alexScenario.taxYear },
      facts: alexScenario.facts,
      decisions: alexScenario.decisions,
    };
    const blank = async (formId: string, path: string) => ({
      formId,
      pdfBytes: new Uint8Array(await fs.readFile(resolve(SOURCES_DIR, path))),
    });
    const blanks = [
      await blank("form-1040", "2025/forms/federal/1040/blank.pdf"),
      await blank("form-540", "2025/forms/state/ca/540/blank.pdf"),
    ];
    const other = { ...inputs, filing: { ...inputs.filing, id: "other" }, facts: [] };
    const filled = await handleEngineRequest({ id: 21, type: "fillForms", inputs, blanks });
    const empty = await handleEngineRequest({ id: 22, type: "fillForms", inputs: other, blanks });
    if (!filled.ok || filled.type !== "fillForms") throw new Error("the forms were not filled");
    if (!empty.ok || empty.type !== "fillForms") throw new Error("the forms were not filled");
    expect(filled.forms.map((form) => form.formId)).toEqual(["form-1040", "form-540"]);
    expect(filled.forms[0].linesPopulated).toBeGreaterThan(empty.forms[0].linesPopulated);
    expect(filled.forms.flatMap((form) => form.warnings)).toEqual([]);
    for (const { pdfBytes } of filled.forms) {
      expect(pdfBytes.byteLength).toBeGreaterThan(50_000);
      expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe("%PDF-");
    }
  }, 15_000);

  it("BrowserBuffer shim handles Uint8Array, ArrayBuffer, strings, and instanceof checks", () => {
    const raw = new Uint8Array([37, 80, 68, 70, 45]); // %PDF-
    expect(BrowserBuffer.from(raw)).toBeInstanceOf(Uint8Array);
    expect(BrowserBuffer.isBuffer(raw)).toBe(true);
    expect(new TextDecoder().decode(BrowserBuffer.from("%PDF-"))).toBe("%PDF-");
    expect(new BrowserBuffer(4) instanceof BrowserBuffer).toBe(true);
  });

  it("derives Prior-Year Workpaper (Schedule 1 breakdown + carryovers) and Required Attachments inside the Worker", async () => {
    const evalRes = await handleEngineRequest({
      id: 10,
      type: "evaluate",
      inputs: {
        filing: { id: "prior-year-worker-proof", taxYear: 2025 },
        facts: [
          ...alexScenario.facts,
          {
            id: "f-py-1040",
            userId: "local",
            taxYear: 2025,
            category: "prior_year_return",
            key: "prior_year_return.form_1040",
            value: {
              returnYear: 2024,
              filingStatus: "single",
              itemized: false,
              lines: {
                line1z: 75000,
                line8: 4200,
                line9: 79200,
                line11: 79200,
                line24: 8500,
                line36: 400,
              },
            },
            sourceNote: "2024 Form 1040 PDF",
            createdAt: "2026-04-29T00:00:00Z",
          },
          {
            id: "f-py-sched1",
            userId: "local",
            taxYear: 2025,
            category: "prior_year_return",
            key: "prior_year_return.schedule_1",
            value: { returnYear: 2024, line3: 4200 },
            sourceNote: "2024 Schedule 1 PDF",
            createdAt: "2026-04-29T00:00:00Z",
          },
        ],
        decisions: alexScenario.decisions,
      },
    });

    if (!evalRes.ok || evalRes.type !== "evaluate") {
      throw new Error(`prior-year eval failed: ${evalRes.ok ? "wrong type" : evalRes.error}`);
    }

    expect(evalRes.summary.priorYear.hasPriorYearReturn).toBe(true);
    expect(evalRes.summary.priorYear.headline.federalAgi).toBe(79200);
    expect(evalRes.summary.priorYear.headline.federalOverpaymentApplied).toBe(400);
    /* Schedule 1 Part I business income row appears in incomeBreakdown (PR #1110) */
    expect(
      evalRes.summary.priorYear.incomeBreakdown.some(
        (row) => row.line === "Sched 1 · 3" && row.amount === 4200,
      ),
    ).toBe(true);
    /* Derived 2025 facts (e.g., prior-year AGI, overpayment applied) automatically populate */
    expect(evalRes.summary.priorYear.derivedFacts.length).toBeGreaterThan(0);
    expect(Array.isArray(evalRes.summary.attachments)).toBe(true);
  }, 15_000);
});
