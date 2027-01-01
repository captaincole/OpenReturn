import { describe, expect, it } from "vitest";
import {
  FILED_RETURN_READER,
  isReadableFile,
  readingsToUse,
  withoutPagesOfFiledReturn,
  yearsOf,
  type ShelfReading,
  type ShelfUse,
} from "../../../src/core/documentShelf";

function reading(id: string, over: Partial<ShelfReading>): ShelfReading {
  return {
    id,
    documentId: "doc-1",
    position: 0,
    toolName: "ingest-w2-structured",
    label: "W-2",
    issuer: "Acme",
    taxYear: 2025,
    input: { year: 2025, box1: 100 },
    problem: null,
    ...over,
  };
}

describe("the document shelf", () => {
  it("takes a PDF or a picture and skips hidden and other files", () => {
    expect(isReadableFile("w2-acme.PDF")).toBe(true);
    expect(isReadableFile("scan.jpeg")).toBe(true);
    expect(isReadableFile(".DS_Store")).toBe(false);
    expect(isReadableFile("notes.txt")).toBe(false);
    expect(isReadableFile("no-extension")).toBe(false);
  });

  it("offers a return only the readings of its year that it has not taken", () => {
    const readings = [
      reading("this-year", {}),
      reading("already-used", {}),
      reading("last-year", { taxYear: 2024 }),
      reading("no-reader", { toolName: null, input: null, problem: "no reader" }),
      reading("failed-check", { input: null, problem: "did not pass" }),
    ];
    const uses: ShelfUse[] = [{ readingId: "already-used", documentId: "doc-1", filingId: "f-1" }];
    expect(readingsToUse(readings, uses, 2025).map((reading) => reading.id)).toEqual(["this-year"]);
    expect(readingsToUse(readings, [], 2024).map((reading) => reading.id)).toEqual(["last-year"]);
  });

  it("offers a filed return to the return of the next tax year", () => {
    const filed = reading("filed-2024", {
      toolName: FILED_RETURN_READER,
      label: "2024 filed tax return",
      taxYear: 2024,
    });
    expect(readingsToUse([filed], [], 2025).map((reading) => reading.id)).toEqual(["filed-2024"]);
    expect(readingsToUse([filed], [], 2024)).toEqual([]);
  });

  it("lists a document's tax years newest first", () => {
    const readings = [
      reading("a", { taxYear: 2024 }),
      reading("b", {}),
      reading("c", { taxYear: null }),
    ];
    expect(yearsOf(readings)).toEqual([2025, 2024]);
    expect(yearsOf([reading("c", { taxYear: null })])).toEqual([]);
  });

  it("keeps a filed return as one entry and drops its own pages", () => {
    const forms = [
      { reader: FILED_RETURN_READER, label: "2024 filed tax return" },
      { reader: "none", label: "Form 4868" },
      { reader: "none", label: "Two-Year Comparison Worksheet" },
      { reader: "ingest-w2-structured", label: "W-2" },
    ];
    const kept = withoutPagesOfFiledReturn(forms, ["ingest-w2-structured"]);
    expect(kept.map((form) => form.label)).toEqual(["2024 filed tax return", "W-2"]);
  });

  it("changes nothing in a file with no filed return", () => {
    const forms = [
      { reader: "none", label: "Property tax bill" },
      { reader: "ingest-w2-structured", label: "W-2" },
    ];
    expect(withoutPagesOfFiledReturn(forms, ["ingest-w2-structured"])).toEqual(forms);
  });
});
