/*
 * Form 5713's pure rules (federal/5713/lines.ts). The instructions publish no
 * example with numbers for this form; each test is a rule the instructions
 * state, named by its block id, or a limit that needs no source.
 */

import { describe, expect, it } from "vitest";
import type {
  BoycottOperation,
  BoycottRequest,
  InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import {
  LINE_13B_ROWS,
  TABLE_ROWS,
  anyAgreement,
  anyControlledForeignCorporation,
  anyRequest,
  excludesExtraterritorialIncome,
  identifyingNumberText,
  line13a,
  line6eFromCopies,
  operationRows,
  reportsForKind,
  requestRows,
  type ExtraterritorialCopy,
} from "../../../../src/federal/5713/lines.js";

const operation = (id: string, value: Partial<BoycottOperation> = {}): BoycottOperation => ({
  id,
  table: "listed_israel",
  country: "Qatar",
  person: "taxpayer",
  activityCode: "541330",
  activityDescription: "Engineering services",
  ...value,
});

const request = (value: Partial<BoycottRequest> = {}): BoycottRequest => ({
  country: "Qatar",
  person: "taxpayer",
  activityCode: "541330",
  activityDescription: "Engineering services",
  code: "01",
  requests: 1,
  agreements: 0,
  ...value,
});

const report = (
  value: Partial<InternationalBoycottReportValue> = {},
): InternationalBoycottReportValue => ({
  entities: [
    {
      id: "fc",
      kind: "foreign_corporation",
      name: "Fen Holdings BV",
      controlledForeignCorporation: false,
    },
    { id: "lp", kind: "partnership", name: "Moor Partners LP", identifyingNumber: "00-0000001" },
    { id: "unused-trust", kind: "trust", name: "Idle Trust" },
  ],
  operations: [],
  requests: [],
  ...value,
});

describe("Form 5713 Part I rows (irs-5713-inst-2025::sec::line-8::b01)", () => {
  it("does not use separate lines for separate operations by the same person in the same country", () => {
    const rows = operationRows(
      report({ operations: [operation("sale"), operation("lease", { country: " qatar " })] }),
      "listed_israel",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].operationIds).toEqual(["sale", "lease"]);
    expect(rows[0].country).toBe("Qatar");
  });

  it("uses a separate line for each country and each person having operations", () => {
    const rows = operationRows(
      report({
        operations: [
          operation("own"),
          operation("corp", { entityId: "fc" }),
          operation("kuwait", { country: "Kuwait" }),
          operation("spouse", { person: "spouse" }),
        ],
      }),
      "listed_israel",
    );
    expect(rows.map((row) => [row.country, row.person, row.entity?.id])).toEqual([
      ["Qatar", "taxpayer", undefined],
      ["Qatar", "taxpayer", "fc"],
      ["Kuwait", "taxpayer", undefined],
      ["Qatar", "spouse", undefined],
    ]);
  });

  it("keeps each table's operations apart (line-9::b01, line-10::b01)", () => {
    const value = report({
      operations: [operation("listed"), operation("other", { table: "other_boycott" })],
    });
    expect(operationRows(value, "listed_israel")).toHaveLength(1);
    expect(operationRows(value, "nonlisted_israel")).toHaveLength(0);
    expect(operationRows(value, "other_boycott")[0].operationIds).toEqual(["other"]);
  });

  it("prints the rows the face has: line 8 a–o, lines 9 and 10 a–h, line 13b a–p", () => {
    expect(TABLE_ROWS).toEqual({ listed_israel: 15, nonlisted_israel: 8, other_boycott: 8 });
    expect(LINE_13B_ROWS).toBe(16);
  });
});

describe("Form 5713 line 13b rows (irs-5713-inst-2025::sec::line-13b::b01)", () => {
  it("totals requests and agreements of the same type by the same person in the same country", () => {
    const rows = requestRows(
      report({
        requests: [
          request({ requests: 2 }),
          request({ requests: 0, agreements: 1 }),
          request({ code: "05", requests: 1 }),
        ],
      }),
    );
    expect(rows.map((row) => [row.code, row.requests, row.agreements])).toEqual([
      ["01", 2, 1],
      ["05", 1, 0],
    ]);
  });

  it("drops a row with no request and no agreement", () => {
    expect(requestRows(report({ requests: [request({ requests: 0 })] }))).toEqual([]);
  });

  it("answers lines 11, 12 and 13a from the rows (part-ii::b01, line-12::b01)", () => {
    const rows = requestRows(
      report({
        requests: [request({ requests: 2 }), request({ code: "04", requests: 0, agreements: 1 })],
      }),
    );
    expect([anyRequest(rows), anyAgreement(rows)]).toEqual([true, true]);
    expect(line13a(rows, "01")).toEqual({ requested: true, agreed: false });
    expect(line13a(rows, "04")).toEqual({ requested: false, agreed: true });
    expect(line13a(rows, "02")).toEqual({ requested: false, agreed: false });
    const requestsOnly = requestRows(report({ requests: [request()] }));
    expect([anyRequest(requestsOnly), anyAgreement(requestsOnly)]).toEqual([true, false]);
  });
});

describe("Form 5713 line 7 from the entities (irs-5713-inst-2025::sec::lines-8-through-13::b01, b02)", () => {
  it("counts an entity only when an operation or a request names it", () => {
    const value = report({ operations: [operation("lp-op", { entityId: "lp" })] });
    expect(reportsForKind(value, "partnership")).toBe(true);
    expect(reportsForKind(value, "trust")).toBe(false);
    expect(reportsForKind(value, "foreign_corporation")).toBe(false);
    const viaRequest = report({ requests: [request({ entityId: "fc" })] });
    expect(reportsForKind(viaRequest, "foreign_corporation")).toBe(true);
  });

  it("ignores zero-count request entries in reportedEntities and line 7a/7b/7g/7h (5713-F3)", () => {
    const zeroOnly = report({
      entities: [
        {
          id: "cfc",
          kind: "foreign_corporation",
          name: "Idle CFC Ltd",
          controlledForeignCorporation: true,
        },
        { id: "lp", kind: "partnership", name: "Idle LP" },
        { id: "tr", kind: "trust", name: "Idle Trust" },
      ],
      requests: [
        request({ entityId: "cfc", requests: 0, agreements: 0 }),
        request({ entityId: "lp", requests: 0, agreements: 0 }),
        request({ entityId: "tr", requests: 0, agreements: 0 }),
      ],
    });
    expect(reportsForKind(zeroOnly, "foreign_corporation")).toBe(false);
    expect(reportsForKind(zeroOnly, "partnership")).toBe(false);
    expect(reportsForKind(zeroOnly, "trust")).toBe(false);
    expect(anyControlledForeignCorporation(zeroOnly)).toBe(false);
  });

  it("answers line 7b Yes with one CFC, No with none, and waits while one is unanswered", () => {
    const corporation = (cfc: boolean | undefined) =>
      report({
        entities: [
          { id: "fc", kind: "foreign_corporation", name: "Fen", controlledForeignCorporation: cfc },
        ],
        operations: [operation("op", { entityId: "fc" })],
      });
    expect(anyControlledForeignCorporation(corporation(true))).toBe(true);
    expect(anyControlledForeignCorporation(corporation(false))).toBe(false);
    expect(anyControlledForeignCorporation(corporation(undefined))).toBeUndefined();
  });
});

describe("Form 5713 column (2) (irs-5713-inst-2025::sec::line-8::b01)", () => {
  it("enters the filer's number, then the entity's name and number in parentheses", () => {
    expect(identifyingNumberText("400-00-0001")).toBe("400-00-0001");
    expect(
      identifyingNumberText("400-00-0001", {
        id: "fc",
        kind: "foreign_corporation",
        name: "Fen BV",
        identifyingNumber: "98-0000001",
      }),
    ).toBe("400-00-0001 (Fen BV, 98-0000001)");
    expect(
      identifyingNumberText("400-00-0001", { id: "t", kind: "trust", name: "Idle Trust" }),
    ).toBe("400-00-0001 (Idle Trust)");
  });
});

describe("Form 5713 line 6e and line 7j from Form 8873 (irs-5713-inst-2025::sec::line-6e::b01)", () => {
  const copy = (value: Partial<ExtraterritorialCopy> = {}): ExtraterritorialCopy => ({
    key: "eti.one",
    waits: false,
    part4: { line49: 12000, line52: 1500 },
    ...value,
  });

  it("is blank with no Form 8873, and adds line 49 of every Form 8873", () => {
    expect(line6eFromCopies([])).toBeUndefined();
    expect(line6eFromCopies([copy(), copy({ key: "eti.two", part4: { line49: 3000 } })])).toBe(
      15000,
    );
  });

  it("is a gap when a Form 8873 is a gap or skips line 49, and waits while one waits", () => {
    expect(line6eFromCopies([copy({ gap: "repealed" })])).toBe("repealed");
    expect(line6eFromCopies([copy({ part4: { line52: 100 } })])).toContain("line 49");
    expect(line6eFromCopies([copy({ waits: true, part4: undefined })])).toBeUndefined();
  });

  it("answers line 7j Yes with an exclusion on line 52", () => {
    expect(excludesExtraterritorialIncome([])).toBe(false);
    expect(excludesExtraterritorialIncome([copy()])).toBe(true);
    expect(excludesExtraterritorialIncome([copy({ part4: { line49: 10, line52: 0 } })])).toBe(
      false,
    );
    expect(excludesExtraterritorialIncome([copy({ part4Gap: "no alternative" })])).toBe(
      "no alternative",
    );
  });
});
