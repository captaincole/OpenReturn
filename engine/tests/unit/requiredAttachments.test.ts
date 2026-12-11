/*
 * The required attachments of a return (src/requiredAttachments.ts): only a
 * form that files asks, a waiting attachment is a missing input of its form,
 * and a fact that names a document satisfies it.
 */

import { describe, expect, it } from "vitest";
import { attachedDocumentId, attachmentFactKey } from "../../src/facts/index.js";
import type { FilingInfo } from "../../src/filingInfo.js";
import {
  withRequiredAttachments,
  type FormWithAttachments,
} from "../../src/requiredAttachments.js";
import {
  makeDecisionsView,
  makeFactsView,
  type AnyFormField,
  type EvaluatedForm,
} from "../../src/types.js";

const form = (formId: string, files: boolean): EvaluatedForm<AnyFormField> => ({
  formId,
  jurisdiction: "federal",
  title: formId,
  taxYear: 2025,
  mustFile: { ok: true, value: files, rationale: "test", supportingFactKeys: [] },
  missingInputs: ["own.answer"],
  fields: [],
});

const spec = (formId: string): FormWithAttachments => ({
  formId,
  attachments: [
    {
      id: `${formId}.statement`,
      title: "A statement",
      kind: "taxpayer_statement",
      source: "doc::sec::x::b01",
      requiredFor: () => [{ instance: "one", about: "The first" }, { instance: "two" }],
    },
  ],
});

function run(forms: EvaluatedForm<AnyFormField>[], facts: Record<string, unknown> = {}) {
  const rows = Object.entries(facts).map(([key, value]) => ({
    id: key,
    userId: "u",
    taxYear: 2025,
    category: "other",
    key,
    value,
    sourceNote: null,
    createdAt: "2026-01-01T00:00:00Z",
  }));
  return withRequiredAttachments(
    {
      filingInfo: {} as FilingInfo,
      ctx: { taxYear: 2025, facts: makeFactsView(rows), decisions: makeDecisionsView([]) },
      forms: new Map(forms.map((each) => [each.formId, each])),
    },
    [spec("form-a"), spec("form-b"), { formId: "form-c" }],
  );
}

describe("required attachments", () => {
  it("builds the fact key from the attachment and its instance", () => {
    expect(attachmentFactKey("form-a.statement")).toBe("attachment.form-a.statement");
    expect(attachmentFactKey("form-a.statement", "one")).toBe("attachment.form-a.statement.one");
  });

  it("reads a document id only from a value that names one", () => {
    expect(attachedDocumentId({ documentId: "doc-1" })).toBe("doc-1");
    expect(attachedDocumentId({ documentId: " " })).toBeUndefined();
    expect(attachedDocumentId(true)).toBeUndefined();
    expect(attachedDocumentId("doc-1")).toBeUndefined();
    expect(attachedDocumentId(undefined)).toBeUndefined();
  });

  it("asks only the forms that file, and adds each waiting key to its form", () => {
    const result = run([form("form-a", true), form("form-b", false), form("form-c", true)]);
    expect(result.attachments.map((each) => each.key)).toEqual([
      "attachment.form-a.statement.one",
      "attachment.form-a.statement.two",
    ]);
    expect(result.attachments[0]).toMatchObject({
      formId: "form-a",
      attachmentId: "form-a.statement",
      about: "The first",
      documentId: undefined,
    });
    expect(result.forms.get("form-a")!.missingInputs).toEqual([
      "own.answer",
      "attachment.form-a.statement.one",
      "attachment.form-a.statement.two",
    ]);
    expect(result.forms.get("form-b")!.missingInputs).toEqual(["own.answer"]);
    expect(result.forms.get("form-c")!.missingInputs).toEqual(["own.answer"]);
  });

  it("is satisfied by a fact that names the document", () => {
    const result = run([form("form-a", true)], {
      "attachment.form-a.statement.one": { documentId: "doc-1" },
      "attachment.form-a.statement.two": true,
    });
    expect(result.attachments.map((each) => each.documentId)).toEqual(["doc-1", undefined]);
    expect(result.forms.get("form-a")!.missingInputs).toEqual([
      "own.answer",
      "attachment.form-a.statement.two",
    ]);
  });
});
