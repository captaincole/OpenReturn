/*
 * Schedule B (Form 8995-A): the requirements of an aggregation
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13) and line 4.
 * Source of the totals: 26 CFR 1.199A-1(d)(4)(viii), Example 8
 * (cfr-26-2025::sec::s1.199a-1::d-4-viii): businesses X, Y and Z aggregated.
 */

import { describe, expect, it } from "vitest";
import type { QbiAggregationFactValue } from "../../../../src/facts/index.js";
import {
  aggregationMembers,
  aggregationProblem,
  columnTotal,
  line1Text,
  wrapIntoRows,
} from "../../../../src/federal/8995-a-schedule-b/lines.js";
import type { QbiBusiness } from "../../../../src/federal/qbi/filingInfo.js";

const business = (factKey: string, fields: Partial<QbiBusiness> = {}): QbiBusiness => ({
  factKey,
  kind: "business",
  owner: "taxpayer",
  name: factKey,
  specifiedService: false,
  ownersOnlyBusiness: false,
  ...fields,
});

const aggregation = (fields: Partial<QbiAggregationFactValue> = {}): QbiAggregationFactValue => ({
  description: "Three bakeries under one name",
  factors: ["same_products_or_services", "shared_facilities_or_elements"],
  commonOwnership: true,
  changedFromPriorYear: false,
  businessKeys: ["business.x", "business.y", "business.z"],
  ...fields,
});

const MEMBERS = [business("business.x"), business("business.y"), business("business.z")];

describe("26 CFR 1.199A-1(d)(4)(viii), Example 8: the aggregated totals", () => {
  it("QBI 1,000,000 + 1,000,000 + 2,000 = 2,002,000; W-2 wages 1,000,000", () => {
    expect(columnTotal([1000000, 1000000, 2000])).toBe(2002000);
    expect(columnTotal([500000, 0, 500000])).toBe(1000000);
  });

  it("a total waits for every row", () => {
    expect(columnTotal([1000, undefined])).toBeUndefined();
  });
});

describe("the requirements (b13)", () => {
  it("a valid aggregation has no problem", () => {
    expect(aggregationProblem(aggregation(), MEMBERS)).toBeUndefined();
  });

  it("item 2: no SSTB", () => {
    const members = [...MEMBERS.slice(0, 2), business("business.z", { specifiedService: true })];
    expect(aggregationProblem(aggregation(), members)).toContain("SSTB");
  });

  it("item 3: at least two factors, counted once each", () => {
    const one = aggregation({ factors: ["operated_in_coordination", "operated_in_coordination"] });
    expect(aggregationProblem(one, MEMBERS)).toContain("two of the three factors");
  });

  it("item 1: common ownership and the same tax year", () => {
    expect(aggregationProblem(aggregation({ commonOwnership: false }), MEMBERS)).toContain("50%");
  });

  it("two or more businesses, all on the return, and three rows at most", () => {
    const solo = aggregation({ businessKeys: ["business.x"] });
    expect(aggregationProblem(solo, MEMBERS.slice(0, 1))).toContain("two or more");
    expect(aggregationProblem(aggregation(), MEMBERS.slice(0, 2))).toContain("not a QBI");
    const four = aggregation({ businessKeys: ["a", "b", "c", "d"] });
    const fourMembers = ["a", "b", "c", "d"].map((key) => business(key));
    expect(aggregationProblem(four, fourMembers)).toContain("three rows");
  });

  it("waits while a member's specified-service answer is open", () => {
    const members = [
      ...MEMBERS.slice(0, 2),
      business("business.z", { specifiedService: undefined }),
    ];
    expect(aggregationProblem(aggregation(), members)).toBe("waiting");
  });

  it("the members come in the order the aggregation names them", () => {
    const named = aggregation({ businessKeys: ["business.z", "business.x"] });
    expect(aggregationMembers(named, MEMBERS).map((member) => member.factKey)).toEqual([
      "business.z",
      "business.x",
    ]);
  });
});

describe("lines 1 and 2 in three rows", () => {
  it("line 1 names the description, the factors and the ownership", () => {
    const text = line1Text(aggregation());
    expect(text).toContain("Three bakeries under one name");
    expect(text).toContain("1.199A-4");
    expect(text).toContain("50% or more");
  });

  it("wraps on words, at most the width a row", () => {
    const rows = wrapIntoRows("one two three four five six", 9, 3);
    expect(rows).toEqual(["one two", "three", "four five six"]);
  });

  it("short text leaves the other rows empty", () => {
    expect(wrapIntoRows("Formed a new shop", 110, 3)).toEqual(["Formed a new shop", "", ""]);
  });

  it("keeps every word: the rows join back to the text", () => {
    const text = line1Text(aggregation());
    expect(wrapIntoRows(text, 110, 3).filter(Boolean).join(" ")).toBe(text);
  });
});
