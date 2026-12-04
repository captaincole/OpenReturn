/*
 * Form 1040 line 1h (irs-1040-inst-2025::sec::line-1h::b01, b02, b03): the
 * elective-deferral limit by age and plan, and corrective distributions.
 * tcb-us-010 (born 1975, a disability pension on line 1h) with one change each.
 */

import { describe, expect, it } from "vitest";
import {
  makeElectiveDeferralKey,
  makeRetirementDistributionFactKey,
  type ElectiveDeferralAnswer,
  type RetirementDistributionFactValue,
  type W2Box12Entry,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { excessDeferrals } from "../../../../src/federal/1040/excessDeferrals.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { tcbUs010Scenario as base } from "../../../scenarios/tcb-us-010/index.js";

const withBox12 = (box12: W2Box12Entry[], dob: string) =>
  base.facts.map((fact) => {
    if (fact.key === "employer.employer") {
      return { ...fact, value: { ...(fact.value as object), box12 } };
    }
    return fact.key === "identity.dob" ? { ...fact, value: dob } : fact;
  });

const answer = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "retirement",
  key,
  value,
});

const deferrals = (facts: TaxFactRow[]) =>
  excessDeferrals(makeResolverInputs({ facts, decisions: base.decisions }));

const key = (name: ElectiveDeferralAnswer) => makeElectiveDeferralKey("taxpayer", name);

/*
 * Law audit 1040-F24: every excess over the limit is figured, not only one
 * over the most generous limit. Before, $1,500 over the 403(b) limit, $500
 * over the SIMPLE limit and $6,500 over the 457(b) limit put $0 on line 1h.
 */
describe("excess elective deferrals", () => {
  it.each([
    ["under 50: 23,500", "06/01/1985", [{ code: "D", amount: 23500 }], 0],
    ["under 50: one dollar over", "06/01/1985", [{ code: "D", amount: 23501 }], 1],
    ["50 to 59: a 7,500 catch-up", "06/01/1970", [{ code: "D", amount: 31000 }], 0],
    ["50 to 59: one dollar over", "06/01/1970", [{ code: "D", amount: 31001 }], 1],
    ["60 to 63: an 11,250 catch-up", "06/01/1964", [{ code: "D", amount: 34750 }], 0],
    ["60 to 63: one dollar over", "06/01/1964", [{ code: "D", amount: 34751 }], 1],
    ["64: back to 7,500", "06/01/1961", [{ code: "D", amount: 31001 }], 1],
    [
      "a SIMPLE plan next to a 401(k): the 23,500 limit",
      "06/01/1985",
      [
        { code: "S", amount: 10000 },
        { code: "D", amount: 13500 },
      ],
      0,
    ],
    [
      "only designated Roth contributions: the excess stays off line 1h",
      "06/01/1985",
      [{ code: "AA", amount: 25000 }],
      0,
    ],
  ] as Array<[string, string, W2Box12Entry[], number]>)("%s", (_, dob, box12, excess) => {
    expect(deferrals(withBox12(box12, dob))).toEqual({ kind: "amount", amount: excess });
  });

  it("two 403(b) W-2s of $25,000: asks the 15-year increase, $1,500 without it", () => {
    const facts = withBox12(
      [
        { code: "E", amount: 12500 },
        { code: "E", amount: 12500 },
      ],
      "06/01/1985",
    );
    expect(deferrals(facts)).toEqual({
      kind: "waits",
      keys: [key("section_403b_15_year_increase")],
    });
    const none = [...facts, answer(key("section_403b_15_year_increase"), 0)];
    expect(deferrals(none)).toEqual({ kind: "amount", amount: 1500 });
    const full = [...facts, answer(key("section_403b_15_year_increase"), 3000)];
    expect(deferrals(full)).toEqual({ kind: "amount", amount: 0 });
  });

  it("SIMPLE plans of $17,000: asks for the higher limit, $500 without it", () => {
    const facts = withBox12([{ code: "S", amount: 17000 }], "06/01/1985");
    expect(deferrals(facts)).toEqual({ kind: "waits", keys: [key("simple_higher_limit")] });
    const regular = [...facts, answer(key("simple_higher_limit"), false)];
    expect(deferrals(regular)).toEqual({ kind: "amount", amount: 500 });
    const higher = [...facts, answer(key("simple_higher_limit"), true)];
    expect(deferrals(higher)).toEqual({ kind: "amount", amount: 0 });
  });

  it("457(b) deferrals of $30,000: their own limit, $6,500 without the 3-year limit", () => {
    const facts = withBox12([{ code: "G", amount: 30000 }], "06/01/1985");
    expect(deferrals(facts)).toEqual({ kind: "waits", keys: [key("section_457b_special_limit")] });
    const none = [...facts, answer(key("section_457b_special_limit"), 0)];
    expect(deferrals(none)).toEqual({ kind: "amount", amount: 6500 });
    const special = [...facts, answer(key("section_457b_special_limit"), 47000)];
    expect(deferrals(special)).toEqual({ kind: "amount", amount: 0 });
  });

  it("457(b) and 401(k) deferrals of $23,500 each: no excess", () => {
    const box12 = [
      { code: "G", amount: 23500 },
      { code: "D", amount: 23500 },
    ];
    expect(deferrals(withBox12(box12, "06/01/1985"))).toEqual({ kind: "amount", amount: 0 });
  });

  it("pre-tax and Roth deferrals over the limit: asks the Roth part of the excess", () => {
    const facts = withBox12(
      [
        { code: "D", amount: 20000 },
        { code: "AA", amount: 5000 },
      ],
      "06/01/1985",
    );
    expect(deferrals(facts)).toEqual({ kind: "waits", keys: [key("excess_roth_part")] });
    const roth = [...facts, answer(key("excess_roth_part"), 1000)];
    expect(deferrals(roth)).toEqual({ kind: "amount", amount: 500 });
  });

  it("puts the excess on line 1h next to the disability pension, and asks on Form 1040", () => {
    const facts = withBox12([{ code: "D", amount: 25000 }], "06/01/1985");
    expect(form1040(facts)("line.1h_amount")).toBe(11000 + 1500);
    expect(form1040(facts)("line.1h_type")).toBe("Disability pension, Excess deferrals");
    const asked = withBox12([{ code: "E", amount: 25000 }], "06/01/1985");
    expect(form1040(asked)("line.1h_amount")).toBeUndefined();
  });

  it("with a code 8 corrective distribution, an excess is a gap: it may be the same", () => {
    const facts = withBox12([{ code: "D", amount: 25000 }], "06/01/1985");
    const corrective = withCorrective("8").filter((fact) => fact.key === PAYER_KEY);
    const both = [...facts, ...corrective];
    expect(form1040(both)("line.1h_amount")).toBe("unsupported");
  });
});

const PAYER_KEY = makeRetirementDistributionFactKey("plan", "code-8");
const withCorrective = (box7: string) => [
  ...base.facts,
  {
    ...base.facts[0],
    id: "f-corrective",
    category: "retirement",
    key: PAYER_KEY,
    value: {
      payerName: "Plan",
      box1: 500,
      box2a: 500,
      box7,
      box7IraSepSimple: false,
    } satisfies RetirementDistributionFactValue,
  },
];

function form1040(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "line-1h-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-1040")!;
  return (id: string) => {
    const field = form.fields.find((each) => each.fieldId === `form-1040.${id}`)!;
    return field.result.ok
      ? field.result.value
      : field.result.unsupported
        ? "unsupported"
        : undefined;
  };
}

describe("corrective distributions", () => {
  it("code 8 goes on line 1h, not line 5a", () => {
    const line = form1040(withCorrective("8"));
    expect(line("line.1h_amount")).toBe(11500);
    expect(line("line.5a")).toBeUndefined();
  });

  it("code P or a designated Roth excess (B) is unsupported on line 1h", () => {
    expect(form1040(withCorrective("P"))("line.1h_amount")).toBe("unsupported");
    expect(form1040(withCorrective("B8"))("line.1h_amount")).toBe("unsupported");
  });
});
