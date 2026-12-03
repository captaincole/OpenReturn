/*
 * The binding contract (defineForm.ts): a binding may return unsupported(reason)
 * for one case the engine does not handle, and the field is then an engine gap
 * with that reason, not a value.
 */

import { describe, expect, it } from "vitest";
import { buildCatalogFromFixtures } from "../../src/catalog.js";
import { defineForm, valueOrGap } from "../../src/defineForm.js";
import { evaluateForm } from "../../src/engine.js";
import { unsupported, type DerivationContext } from "../../src/types.js";

const FORM_ID = "test-unsupported-binding";
const REASON = "No fact gives this case.";

type TestForm = {
  "0.line.1": number | undefined;
  "0.line.2": number | undefined;
  "0.line.3": unknown;
  "0.line.4": unknown;
  "0.line.5": unknown;
};

/* Lines 3 to 5 read lines 1 and 2 back: the plain read and valueOrGap. */
defineForm<TestForm, never>(FORM_ID, {
  bindings: {
    "0.line.1": () => unsupported(REASON),
    "0.line.2": () => 7,
    "0.line.3": (form) => (form["0.line.1"] === undefined ? "blank" : "value"),
    "0.line.4": (form) => {
      const read = valueOrGap(form, "0.line.1") as { reason?: string };
      return read.reason;
    },
    "0.line.5": (form) => valueOrGap(form, `${FORM_ID}.0.line.2`),
  },
});

const catalog = buildCatalogFromFixtures([
  {
    form: { formId: FORM_ID, taxYear: 2025, jurisdiction: "federal", title: "Test" },
    fields: ["0.line.1", "0.line.2", "0.line.3", "0.line.4", "0.line.5"].map((line) => ({
      fieldId: `${FORM_ID}.${line}`,
      label: line,
      category: "other" as const,
      valueType: "numeric" as const,
    })),
  },
]);

const ctx = {
  taxYear: 2025,
  filingInfo: { mustFile: { [FORM_ID]: { decisionKey: "test", value: true } } },
} as unknown as DerivationContext;

describe("a binding that returns unsupported(reason)", () => {
  it("gives an unsupported field with that reason; other bindings keep their values", () => {
    const form = evaluateForm(FORM_ID, ctx, catalog);
    const result = (line: string) =>
      form.fields.find((field) => field.fieldId === `${FORM_ID}.${line}`)?.result;
    expect(result("0.line.1")).toEqual({ ok: false, reason: REASON, unsupported: true });
    expect(result("0.line.2")).toMatchObject({ ok: true, value: 7 });
  });
});

describe("valueOrGap: a reader that must tell a gap from a blank", () => {
  it("reads a gap as its Unsupported result, and a value as the value", () => {
    const form = evaluateForm(FORM_ID, ctx, catalog);
    const result = (line: string) =>
      form.fields.find((field) => field.fieldId === `${FORM_ID}.${line}`)?.result;
    // The plain read sees undefined, and the engine leaves the reader blank behind the gap (gapsOnRead.ts).
    expect(result("0.line.3")).toMatchObject({
      ok: false,
      behindGap: { fieldId: `${FORM_ID}.0.line.1`, reason: REASON },
    });
    expect(result("0.line.4")).toMatchObject({ ok: true, value: REASON });
    expect(result("0.line.5")).toMatchObject({ ok: true, value: 7 });
  });

  it("a plain object holds the value or the gap itself", () => {
    const gap = unsupported(REASON);
    expect(valueOrGap({ "form-x.line.1": gap }, "form-x.line.1")).toBe(gap);
    expect(valueOrGap({ "form-x.line.1": 5 }, "form-x.line.1")).toBe(5);
  });
});
