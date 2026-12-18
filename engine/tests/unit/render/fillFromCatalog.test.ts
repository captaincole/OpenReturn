/* Check both the value the engine computes and the text that reaches a PDF widget. */

import { PDFDocument } from "@cantoo/pdf-lib";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { buildCatalogFromFixtures, loadFromFixture } from "../../../src/catalog.js";
import { defineForm } from "../../../src/defineForm.js";
import { evaluateForm } from "../../../src/engine.js";
import { accountNumberAsEntered } from "../../../src/federal/8888/accounts.js";
import { PlaceholderError } from "../../../src/placeholders.js";
import { fillFromCatalog } from "../../../src/render/fillFromCatalog.js";
import type { AnyFormField, DerivationContext, EvaluatedForm } from "../../../src/types.js";
import { blankPdfPath, catalogPath } from "../../helpers/formPaths.js";

const FORM_ID = "test-placeholder-fill";

async function blankWithWidget(name: string, length: number): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([300, 200]);
  const field = pdf.getForm().createTextField(name);
  field.setMaxLength(length);
  field.addToPage(page, { x: 10, y: 10, width: 200, height: 20 });
  return pdf.save();
}

const catalog = buildCatalogFromFixtures([
  {
    form: { formId: FORM_ID, taxYear: 2025, jurisdiction: "federal", title: "Test" },
    fields: [
      {
        fieldId: `${FORM_ID}.header.ssn`,
        label: "SSN",
        category: "personal_info" as const,
        valueType: "text" as const,
        valueTypeRich: "ssn",
        pdfWidgetName: "ssn",
      },
      {
        fieldId: `${FORM_ID}.account`,
        label: "Account",
        category: "personal_info",
        valueType: "text",
        pdfWidgetName: "account",
      },
      {
        fieldId: `${FORM_ID}.formatted`,
        label: "Formatted",
        category: "personal_info",
        valueType: "text",
        pdfWidgetName: "formatted",
      },
    ],
  },
]);

defineForm<{ account: string; formatted: string }, never>(FORM_ID, {
  bindings: { account: () => accountNumberAsEntered("AC CT-1") },
  formatters: { formatted: (value) => `ACCT-${value}` },
});

const evaluated = (field: string, value: string, formId = FORM_ID) =>
  ({
    formId,
    jurisdiction: "federal",
    title: "Test",
    taxYear: 2025,
    mustFile: { ok: true, value: true, rationale: "", supportingFactKeys: [] },
    missingInputs: [],
    fields: [
      {
        fieldId: `${formId}.${field}`,
        result: { ok: true, value, rationale: "", supportingFactKeys: [] },
      },
    ],
  }) as unknown as EvaluatedForm<AnyFormField>;

async function fill(field: string, value: string, length = 17) {
  const widget = field === "header.ssn" ? "ssn" : field;
  return fillFromCatalog({
    blankPdfBytes: await blankWithWidget(widget, length),
    form: evaluated(field, value),
    catalog,
    flatten: false,
  });
}

describe("computed values and ID tokens", () => {
  it("refuses a token assembled by account normalization before caching the result", () => {
    const ctx = {
      taxYear: 2025,
      filingInfo: { mustFile: { [FORM_ID]: { decisionKey: "test", value: true } } },
    } as unknown as DerivationContext;
    const shared = { fieldResults: new Map(), formMustFiles: new Map() };
    expect(() => evaluateForm(FORM_ID, ctx, catalog, shared)).toThrow(PlaceholderError);
    expect(shared.fieldResults.has(`${FORM_ID}.account`)).toBe(false);
  });
});

describe("fillFromCatalog and ID tokens", () => {
  it.each([
    ["header.ssn", "ssn", "666-12-3456", "666123456"],
    ["account", "account", "00001234-56", "00001234-56"],
  ])("preserves %s in the saved widget", async (field, widget, input, expected) => {
    const result = await fill(field, input, expected.length);
    expect(result.warnings).toEqual([]);
    expect(result.rendered.get(`${FORM_ID}.${field}`)?.[0]?.text).toBe(expected);
    const pdf = await PDFDocument.load(result.pdfBytes);
    expect(pdf.getForm().getTextField(widget).getText()).toBe(expected);
  });

  it.each(["[SSN-1]", "[SSN-01]", "[SSN-12345]"])(
    "refuses %s before stripping to digits",
    async (value) => {
      await expect(fill("header.ssn", value)).rejects.toThrow(PlaceholderError);
    },
  );

  it("rejects a look-alike account number", async () => {
    await expect(fill("account", "ACCT-1")).rejects.toThrow(PlaceholderError);
  });

  it("checks a formatter's return value", async () => {
    await expect(fill("formatted", "1")).rejects.toThrow(PlaceholderError);
  });

  it("checks the shorter string before retrying an overlong value", async () => {
    await expect(fill("account", "AC CT-1", 5)).rejects.toThrow(PlaceholderError);
  });
});

describe("the 2025 Form 1040 widgets", () => {
  const spec = { relativeDir: "federal/1040", taxYear: 2025 };
  it.each([
    ["header.ssn", "[SSN-01]", "666-12-3456", "666123456"],
    ["line.35b_routing_number", "[RTN-01]", "010000000", "010000000"],
    ["line.35d_account_number", "ACCT-1", "00001234-56", "00001234-56"],
  ])("refuses a token and preserves the digits on %s", async (field, token, input, expected) => {
    const formCatalog = await loadFromFixture(catalogPath(spec));
    const blankPdfBytes = await readFile(blankPdfPath(spec));
    const write = (value: string) =>
      fillFromCatalog({
        blankPdfBytes,
        form: evaluated(field, value, "form-1040"),
        catalog: formCatalog,
        flatten: false,
      });
    await expect(write(token)).rejects.toThrow(PlaceholderError);
    const result = await write(input);
    expect(result.warnings).toEqual([]);
    const pdf = await PDFDocument.load(result.pdfBytes);
    const widget = formCatalog.getField(`form-1040.${field}`)!.pdfWidgetName!;
    expect(pdf.getForm().getTextField(widget).getText()).toBe(expected);
  });
});
