import { describe, expect, it } from "vitest";
import type { FormSummary } from "./api";
import { computeStatus, mergeFormsAndDrafts, type DraftRow } from "./formsList";

const GENERATED_AT = "2026-03-01T10:00:00.000Z";

const draft = (formId: string, createdAt = GENERATED_AT): DraftRow => ({
  id: `doc-${formId}`,
  filename: `Form ${formId} — 2025`,
  created_at: createdAt,
  mime_type: "application/pdf",
  size_bytes: 1000,
  metadata: { formId, taxYear: 2025 },
});

const form = (formId: string, files: boolean): FormSummary => ({
  formId: `form-${formId}`,
  jurisdiction: "federal",
  displayName: `Form ${formId}`,
  title: "A form",
  mustFile: { ok: true, value: files, rationale: "test" },
  fieldCount: 10,
  blockedFieldCount: 0,
  unsupportedFieldCount: 0,
  blockers: [],
});

const statusOf = (forms: FormSummary[], drafts: DraftRow[], inputsChangedAt: string | null) =>
  mergeFormsAndDrafts(forms, drafts).map((item) => [
    item.key,
    computeStatus(item, inputsChangedAt),
  ]);

describe("the Forms list status", () => {
  it("shows a PDF made after the last input as generated", () => {
    const status = statusOf([form("1040", true)], [draft("1040")], "2026-03-01T09:59:59.000Z");
    expect(status).toEqual([["1040", "generated"]]);
  });

  it("shows a PDF as generated when the filing has no inputs", () => {
    expect(statusOf([form("1040", true)], [draft("1040")], null)).toEqual([["1040", "generated"]]);
  });

  it("shows a PDF as out of date when a fact was written after it", () => {
    const status = statusOf([form("1040", true)], [draft("1040")], "2026-03-01T10:05:00.000Z");
    expect(status).toEqual([["1040", "out_of_date"]]);
  });

  it("marks the forms data file out of date too", () => {
    const status = statusOf([], [draft("sidecar")], "2026-03-01T10:05:00.000Z");
    expect(status).toEqual([["sidecar", "out_of_date"]]);
  });

  it("judges the newest PDF of a form, not an older one", () => {
    const drafts = [draft("1040", "2026-03-02T10:00:00.000Z"), draft("1040")];
    const status = statusOf([form("1040", true)], drafts, "2026-03-01T10:05:00.000Z");
    expect(status).toEqual([["1040", "generated"]]);
  });

  it("does not show a form that no longer files as generated", () => {
    const status = statusOf([form("schedule-d", false)], [draft("schedule-d")], null);
    expect(status).toEqual([["schedule-d", "not_filing"]]);
  });

  it("keeps the old PDF of a form that no longer files reachable", () => {
    const [item] = mergeFormsAndDrafts([form("schedule-d", false)], [draft("schedule-d")]);
    expect(item.draft?.id).toBe("doc-schedule-d");
  });
});
