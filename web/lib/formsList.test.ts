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

  it("shows a Form 540 that no longer files as not filing, with its PDF reachable", () => {
    const [item] = mergeFormsAndDrafts([form("540", false)], [draft("540")]);
    expect(computeStatus(item, null)).toBe("not_filing");
    expect(item.draft?.id).toBe("doc-540");
  });
});

/* Each run stores its forms, then the forms-data file last (generate-tax-documents). */
const firstRun = [
  draft("sidecar", "2026-03-01T10:00:00.200Z"),
  draft("schedule-d", "2026-03-01T10:00:00.100Z"),
  draft("1040", "2026-03-01T10:00:00.000Z"),
];
const secondRunWithoutScheduleD = [
  draft("sidecar", "2026-03-01T11:00:00.200Z"),
  draft("1040", "2026-03-01T11:00:00.000Z"),
];
const secondRunWithScheduleD = [
  draft("sidecar", "2026-03-01T11:00:00.200Z"),
  draft("schedule-d", "2026-03-01T11:00:00.100Z"),
  draft("1040", "2026-03-01T11:00:00.000Z"),
];

describe("a form the last run did not make", () => {
  const forms = [form("1040", true)];

  it("is not filing, and its old PDF stays reachable", () => {
    const drafts = [...secondRunWithoutScheduleD, ...firstRun];
    const items = mergeFormsAndDrafts(forms, drafts);
    expect(
      items.map((item) => [item.key, computeStatus(item, "2026-03-01T10:30:00.000Z")]),
    ).toEqual([
      ["1040", "generated"],
      ["sidecar", "generated"],
      ["schedule-d", "not_filing"],
    ]);
    expect(items.find((item) => item.key === "schedule-d")?.draft?.created_at).toBe(
      "2026-03-01T10:00:00.100Z",
    );
  });

  it("stays not filing when an input changes later", () => {
    const drafts = [...secondRunWithoutScheduleD, ...firstRun];
    expect(statusOf(forms, drafts, "2026-03-01T11:30:00.000Z")).toEqual([
      ["1040", "out_of_date"],
      ["sidecar", "out_of_date"],
      ["schedule-d", "not_filing"],
    ]);
  });

  it("is generated or out of date when the last run made it", () => {
    const drafts = [...secondRunWithScheduleD, ...firstRun];
    expect(statusOf(forms, drafts, "2026-03-01T10:30:00.000Z")).toContainEqual([
      "schedule-d",
      "generated",
    ]);
    expect(statusOf(forms, drafts, "2026-03-01T11:30:00.000Z")).toContainEqual([
      "schedule-d",
      "out_of_date",
    ]);
  });

  it("counts every draft as the last run's when only one run stored a forms-data file", () => {
    expect(statusOf(forms, firstRun, null)).toContainEqual(["schedule-d", "generated"]);
  });
});
