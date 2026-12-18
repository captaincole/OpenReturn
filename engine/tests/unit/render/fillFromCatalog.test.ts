/* fillFromCatalog refuses to write an ID token, and its warnings never carry a value. */

import { PDFDocument } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { buildCatalogFromFixtures } from "../../../src/catalog.js";
import { PlaceholderError } from "../../../src/placeholders.js";
import { fillFromCatalog } from "../../../src/render/fillFromCatalog.js";
import type { AnyFormField, EvaluatedForm } from "../../../src/types.js";

const FORM_ID = "test-placeholder-fill";

async function blankWithSsnWidget(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([300, 200]);
  const field = pdf.getForm().createTextField("ssn");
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
    ],
  },
]);

const evaluated = (value: string) =>
  ({
    formId: FORM_ID,
    jurisdiction: "federal",
    title: "Test",
    taxYear: 2025,
    mustFile: { ok: true, value: true, rationale: "", supportingFactKeys: [] },
    missingInputs: [],
    fields: [
      {
        fieldId: `${FORM_ID}.header.ssn`,
        result: { ok: true, value, rationale: "", supportingFactKeys: [] },
      },
    ],
  }) as unknown as EvaluatedForm<AnyFormField>;

describe("fillFromCatalog and ID tokens", () => {
  it("writes the digits of a real SSN", async () => {
    const result = await fillFromCatalog({
      blankPdfBytes: await blankWithSsnWidget(),
      form: evaluated("666-12-3456"),
      catalog,
      flatten: false,
    });
    expect(result.rendered.get(`${FORM_ID}.header.ssn`)?.[0]?.text).toBe("666123456");
  });

  it("refuses a token before the comb strips it to a digit", async () => {
    await expect(
      fillFromCatalog({
        blankPdfBytes: await blankWithSsnWidget(),
        form: evaluated("[SSN-1]"),
        catalog,
        flatten: false,
      }),
    ).rejects.toThrow(PlaceholderError);
  });
});
