/*
 * The binding contract (defineForm.ts): a binding may return unsupported(reason)
 * for one case the engine does not handle, and the field is then an engine gap
 * with that reason, not a value. It may return askAgain(reason, factKeys) for
 * answers that contradict each other, and the field then waits for them.
 */

import { describe, expect, it } from "vitest";
import { buildCatalogFromFixtures } from "../../src/catalog.js";
import { defineForm, readPastGap, valueOrGap } from "../../src/defineForm.js";
import { evaluateForm } from "../../src/engine.js";
import { askAgain, unsupported, type DerivationContext } from "../../src/types.js";

const FORM_ID = "test-unsupported-binding";
const REASON = "No fact gives this case.";

type TestForm = {
  "0.line.1": number | undefined;
  "0.line.2": number | undefined;
  "0.line.3": unknown;
  "0.line.4": unknown;
  "0.line.5": unknown;
  "0.line.6": number | undefined;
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
    "0.line.6": () => askAgain(REASON, ["care.cost"]),
  },
});

const catalog = buildCatalogFromFixtures([
  {
    form: { formId: FORM_ID, taxYear: 2025, jurisdiction: "federal", title: "Test" },
    fields: [1, 2, 3, 4, 5, 6].map((line) => ({
      fieldId: `${FORM_ID}.0.line.${line}`,
      label: `0.line.${line}`,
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

describe("a binding that returns askAgain(reason, factKeys)", () => {
  it("gives a line that waits for those answers, and is no gap", () => {
    const { fields } = evaluateForm(FORM_ID, ctx, catalog);
    const result = fields.find((field) => field.fieldId === `${FORM_ID}.0.line.6`)?.result;
    expect(result).toEqual({ ok: false, reason: REASON, missingFactKeys: ["care.cost"] });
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

/*
 * A read of an id that no catalog has is a wrong id in the binding, so the
 * reading line is blocked with the id; it does not read as a blank. A line
 * of a form that is in a catalog but not evaluated yet still waits.
 */
const READS_ID = "test-unknown-field-reads";
const OTHER_FORM = "form-test-not-evaluated";
const KNOWN_OTHER = `${OTHER_FORM}.0.line.1`;
const UNKNOWN_OTHER = `${OTHER_FORM}.0.line.9`;

type ReadsForm = {
  "0.line.1": unknown;
  "0.line.2": unknown;
  "0.line.3": unknown;
  "0.line.4": unknown;
  "0.line.5": unknown;
  "0.line.6": number | undefined;
};

defineForm<ReadsForm, never>(READS_ID, {
  bindings: {
    "0.line.1": (form) => form[UNKNOWN_OTHER] ?? 0,
    "0.line.2": (form) => form["0.line.99"] ?? 0,
    "0.line.3": (form) => valueOrGap(form, UNKNOWN_OTHER) ?? 0,
    "0.line.4": (form) => readPastGap(form, UNKNOWN_OTHER, "test") ?? 0,
    "0.line.5": (form) => form[KNOWN_OTHER] ?? 0,
  },
});

const testField = (fieldId: string) => ({
  fieldId,
  label: fieldId,
  category: "other" as const,
  valueType: "numeric" as const,
});

const readsCatalog = buildCatalogFromFixtures([
  {
    form: { formId: READS_ID, taxYear: 2025, jurisdiction: "federal", title: "Test" },
    fields: ["0.line.1", "0.line.2", "0.line.3", "0.line.4", "0.line.5"].map((line) =>
      testField(`${READS_ID}.${line}`),
    ),
  },
  {
    form: { formId: OTHER_FORM, taxYear: 2025, jurisdiction: "federal", title: "Other" },
    fields: [testField(KNOWN_OTHER)],
  },
]);

const readsCtx = {
  taxYear: 2025,
  filingInfo: { mustFile: { [READS_ID]: { decisionKey: "test", value: true } } },
} as unknown as DerivationContext;

describe("a read of a field id that no catalog has", () => {
  const form = evaluateForm(READS_ID, readsCtx, readsCatalog);
  const result = (line: string) =>
    form.fields.find((field) => field.fieldId === `${READS_ID}.${line}`)?.result;

  it("blocks the reading line with the id, for a full id and a short key", () => {
    expect(result("0.line.1")).toMatchObject({
      ok: false,
      reason: expect.stringContaining(`reads ${UNKNOWN_OTHER} — no such field in the catalog`),
    });
    expect(result("0.line.2")).toMatchObject({
      ok: false,
      reason: expect.stringContaining(`reads ${READS_ID}.0.line.99 — no such field in the catalog`),
    });
  });

  it("blocks a read through valueOrGap or readPastGap the same way", () => {
    for (const line of ["0.line.3", "0.line.4"]) {
      expect(result(line)).toMatchObject({
        ok: false,
        reason: expect.stringContaining(`reads ${UNKNOWN_OTHER} — no such field`),
      });
    }
  });

  it("lets a known field of a form not evaluated yet wait, as before", () => {
    expect(result("0.line.5")).toMatchObject({
      ok: false,
      reason: expect.stringContaining("waiting on a cross-form field"),
    });
  });
});
