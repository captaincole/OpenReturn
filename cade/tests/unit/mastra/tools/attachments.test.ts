import type { RequiredAttachment } from "@openreturn/engine";
import { describe, expect, it } from "vitest";
import type { UserDocumentRow } from "../../../../src/mastra/db/userDocuments";
import {
  attachedDocumentIds,
  attachmentForCade,
  attachmentLinks,
  handOffAttachments,
} from "../../../../src/mastra/tools/core/attachments";

const waiting: RequiredAttachment = {
  key: "attachment.schedule-c.inventory-change-explanation.shop",
  formId: "schedule-c",
  attachmentId: "schedule-c.inventory-change-explanation",
  title: "Explanation of the change in inventory (Schedule C line 34)",
  about: "Corner [Shop]",
  kind: "taxpayer_statement",
  source: "irs-1040sc-face-2025::sec::face-part-iii::b01",
  documentId: undefined,
};

const supplied: RequiredAttachment = {
  ...waiting,
  key: "attachment.form-8283.qualified-appraisal.painting",
  formId: "form-8283",
  attachmentId: "form-8283.qualified-appraisal",
  title: "Signed qualified appraisal",
  about: undefined,
  kind: "from_another_person",
  documentId: "doc-1",
};

const upload = (id: string, filename: string): UserDocumentRow => ({
  id,
  userId: "owner",
  category: "uploads",
  scenario: null,
  filename,
  storagePath: `filing/uploads/${id}.pdf`,
  sizeBytes: 10,
  mimeType: "application/pdf",
  expiresAt: null,
  createdAt: "2026-12-10T00:00:00.000Z",
  metadata: null,
});

const uploads = new Map([["doc-1", upload("doc-1", "appraisal.pdf")]]);

describe("the attachments for Cade", () => {
  it("says whether each document is in, and never its id", () => {
    expect([waiting, supplied].map(attachmentForCade)).toEqual([
      {
        key: waiting.key,
        formId: "schedule-c",
        title: waiting.title,
        about: "Corner [Shop]",
        kind: "taxpayer_statement",
        supplied: false,
      },
      {
        key: supplied.key,
        formId: "form-8283",
        title: "Signed qualified appraisal",
        about: null,
        kind: "from_another_person",
        supplied: true,
      },
    ]);
  });

  it("lists only the ids of the documents that are in", () => {
    expect(attachedDocumentIds([waiting, supplied])).toEqual(["doc-1"]);
  });
});

describe("the hand-off list", () => {
  it("lists each document that is in, with its file name and link", () => {
    expect(handOffAttachments([waiting, supplied], uploads)).toEqual([
      {
        title: "Signed qualified appraisal",
        about: null,
        formId: "form-8283",
        filename: "appraisal.pdf",
        url: "/documents/doc-1",
      },
    ]);
  });

  it("composes the links after a line that says they go with the return", () => {
    const lines = attachmentLinks(
      handOffAttachments([{ ...waiting, documentId: "doc-1" }, supplied], uploads),
    );
    expect(lines).toEqual([
      "",
      "These documents go with the return:",
      "- [Explanation of the change in inventory (Schedule C line 34) — Corner \\[Shop\\]](/documents/doc-1) (appraisal.pdf)",
      "- [Signed qualified appraisal](/documents/doc-1) (appraisal.pdf)",
    ]);
  });

  it("adds nothing when the return needs no attachment", () => {
    expect(attachmentLinks([])).toEqual([]);
  });
});
