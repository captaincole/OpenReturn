import { describe, expect, it } from "vitest";
import { formatFormCode, stageLabel, type PriorYearIngestRun } from "./priorYear";

function runWith(patch: Partial<PriorYearIngestRun>): PriorYearIngestRun {
  return {
    id: "run-1",
    documentId: "doc-1",
    filename: "2024-return.pdf",
    status: "running",
    stage: "inspecting",
    pageCount: null,
    pagesTriaged: null,
    groupsTotal: null,
    groupsCompleted: null,
    formsDetected: [],
    factsWritten: [],
    warnings: [],
    error: null,
    startedAt: "2026-04-01T00:00:00.000Z",
    completedAt: null,
    durationMs: null,
    ...patch,
  };
}

describe("stageLabel", () => {
  it("formats each background ingest stage with counts when present", () => {
    expect(stageLabel(runWith({ stage: "inspecting" }))).toBe("Inspecting PDF…");
    expect(stageLabel(runWith({ stage: "triaging", pageCount: 34, pagesTriaged: 16 }))).toBe(
      "Scanning pages (16 / 34)…",
    );
    expect(stageLabel(runWith({ stage: "extracting", groupsTotal: 5, groupsCompleted: 2 }))).toBe(
      "Reading forms (2 / 5)…",
    );
    expect(stageLabel(runWith({ stage: "saving" }))).toBe("Saving prior-year facts…");
  });
});

describe("formatFormCode", () => {
  it("formats known IRS/FTB codes and falls back cleanly", () => {
    expect(formatFormCode("form_8949")).toBe("Form 8949");
    expect(formatFormCode("schedule_ca")).toBe("CA Schedule CA");
    expect(formatFormCode("custom_form")).toBe("Custom Form");
  });
});
