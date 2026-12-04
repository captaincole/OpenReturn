/*
 * Line 24f: W-2 box 12 code H, "You may deduct the amount deferred subject to
 * the limits that apply" (irs-pub-525-2025::sec::elective-deferrals::b09): "the
 * lesser of— (A) $7,000, or (B) an amount equal to 25 percent of the
 * compensation (as defined in section 415(c)(3)) includible in the individual's
 * gross income" (usc-26-2025::sec::s219::b-3), each person on their own.
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey } from "../../../../src/facts/index.js";
import { schedule1Answers } from "../../../../src/federal/schedule-1/answers.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Owner = "taxpayer" | "spouse";

const w2 = (slug: string, owner: Owner, box1: number, codeH?: number) => ({
  key: makeW2FactKey(slug),
  category: "wages",
  value: {
    owner,
    employerName: slug,
    box1,
    box2: 0,
    ...(codeH === undefined ? {} : { box12: [{ code: "H", amount: codeH }] }),
  },
});

const deduction = (facts: ReturnType<typeof w2>[], status = "single") =>
  schedule1Answers(
    makeResolverInputs({
      facts,
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: status }],
    }),
  ).section501c18dContributions;

describe("schedule-1-F3: line 24f is limited by section 219(b)(3)", () => {
  it("$20,000 of wages and $6,000 deferred: 25% of compensation, $5,000", () => {
    expect(deduction([w2("union", "taxpayer", 20000, 6000)])).toBe(5000);
  });
  it("$60,000 of wages and $8,000 deferred: $7,000", () => {
    expect(deduction([w2("union", "taxpayer", 60000, 8000)])).toBe(7000);
  });
  it("under both limits: the amount deferred", () => {
    expect(deduction([w2("union", "taxpayer", 60000, 3000)])).toBe(3000);
  });
  it("each spouse has the limit, on the compensation from the employer that shows code H", () => {
    expect(
      deduction(
        [
          w2("union", "taxpayer", 60000, 8000),
          w2("plant", "spouse", 12000, 4000),
          w2("store", "spouse", 50000),
        ],
        "married_filing_jointly",
      ),
    ).toBe(10000);
  });
  it("is blank with no code H", () => {
    expect(deduction([w2("store", "taxpayer", 50000)])).toBeUndefined();
  });
});
