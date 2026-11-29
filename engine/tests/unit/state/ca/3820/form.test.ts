/*
 * FTB 3820 on a whole return: who files, what it asks, the gaps, line 10a
 * from Schedule P (540) Section A2, the Schedule CA (540) amounts, FTB 4197's
 * CBIS row, and "no facts, nothing changes". The synthetic liah scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_HIGH_ROAD_CANNABIS_KEYS,
  isCaHighRoadCannabisCompensationFactKey,
  isCaHighRoadCannabisPassThroughFactKey,
  makeCaHighRoadCannabisCompensationFactKey,
  type CaHighRoadCannabisBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { form3820CopyCount } from "../../../../../src/state/ca/3820/copies.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { liahScenario as base } from "../../../../scenarios/synthetic/liah/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

const isHighRoadKey = (key: string) =>
  key === CA_HIGH_ROAD_CANNABIS_KEYS.business ||
  key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover ||
  isCaHighRoadCannabisCompensationFactKey(key) ||
  isCaHighRoadCannabisPassThroughFactKey(key);
const withoutHighRoad = base.facts.filter((each) => !isHighRoadKey(each.key));
const without = (test: (key: string) => boolean) => base.facts.filter((each) => !test(each.key));
const BUSINESS = base.facts.find((each) => each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business)
  ?.value as CaHighRoadCannabisBusinessFactValue;
const withBusiness = (change: Partial<CaHighRoadCannabisBusinessFactValue>) =>
  base.facts.map((each) =>
    each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business
      ? { ...each, value: { ...BUSINESS, ...change } }
      : each,
  );

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3820-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-3820", id);
  const missing = result.forms.get("form-3820")?.missingInputs ?? [];
  const all = new Map<string, unknown>();
  for (const [formId, form] of result.forms) {
    for (const each of form.fields) all.set(each.fieldId, JSON.stringify(each.result));
    all.set(`${formId}.mustFile`, JSON.stringify(form.mustFile));
  }
  return { files, field, value, line, missing, all };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3820 who files", () => {
  it("files with a California return and a credit input", () => {
    expect(evaluate(base.facts).files("form-3820")).toBe(true);
  });

  it("does not file with no high-road cannabis facts", () => {
    expect(evaluate(withoutHighRoad).files("form-3820")).toBe(false);
  });

  it("does not file without a California return", () => {
    const decisions = withDecision("decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, decisions).files("form-3820")).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = withDecision("decisions.scope.must_file_3820", false);
    expect(evaluate(base.facts, decisions).files("form-3820")).toBe(false);
  });

  it("a business with no TCR and no carryover does not qualify and does not file", () => {
    const facts = without(
      (key) =>
        key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover || isCaHighRoadCannabisPassThroughFactKey(key),
    ).map((each) =>
      each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business
        ? { ...each, value: { ...BUSINESS, obtainedTcr: false } }
        : each,
    );
    expect(
      evaluate([...facts, row("other", CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 0)]).files(
        "form-3820",
      ),
    ).toBe(false);
  });

  it("a business without health and retirement benefits keeps only its carryover", () => {
    const result = evaluate(withBusiness({ providesHealthAndRetirement: false }));
    expect(result.files("form-3820")).toBe(true);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBe(0);
    expect(result.line("0.line.6_credit_amount")).toBe(0);
    expect(result.line("0.line.9_total_available_credit")).toBe(4200);
  });
});

describe("FTB 3820 asks", () => {
  it("asks for nothing with every answer given", () => {
    expect(evaluate(base.facts).missing).toEqual([]);
  });

  it("asks for last year's carryover", () => {
    const result = evaluate(without((key) => key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover));
    expect(result.missing).toContain(CA_HIGH_ROAD_CANNABIS_KEYS.carryover);
    expect(result.line("0.line.8_prior_year_carryover")).toBeUndefined();
  });

  it("asks for the business while its TCR number or FTB 4197 activity is missing", () => {
    expect(evaluate(withBusiness({ tcrConfirmationNumber: undefined })).missing).toContain(
      CA_HIGH_ROAD_CANNABIS_KEYS.business,
    );
    expect(evaluate(withBusiness({ activityKey: "ca_cannabis_activity.none" })).missing).toContain(
      CA_HIGH_ROAD_CANNABIS_KEYS.business,
    );
  });

  it("asks for a Worksheet I row with no hours, and line 1 waits", () => {
    const key = makeCaHighRoadCannabisCompensationFactKey("new-hire");
    const result = evaluate([
      ...base.facts,
      row("self_employment", key, {
        employeeName: "New Hire",
        periodStart: "2025-11-01",
        periodEnd: "2025-12-31",
      }),
    ]);
    expect(result.missing).toContain(key);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBeUndefined();
  });
});

describe("FTB 3820 lines on the return", () => {
  it("line 10a is Schedule P (540) Section A2 line 6 column (b), and line 11 carries the rest", () => {
    const result = evaluate(base.facts);
    expect(result.value("schedule-p", "2.part3.6_credit_code")).toBe("246");
    expect(result.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(81734);
    const used = result.value("schedule-p", "2.part3.6_credit_used_col_b");
    expect(result.line("0.line.10a_credit_claimed")).toBe(used);
    expect(result.line("0.line.11_carryover_to_future_years")).toBe(78321 - (used as number));
    expect(result.value("form-540", "line.43_credit_code")).toBe("246");
    expect(result.value("form-540", "line.43_credit_amount")).toBe(used);
  });

  it("one copy for the business and one for each K-1", () => {
    const own = { highRoadOwn: { rows: [], throughSmllc: false } };
    expect(form3820CopyCount(undefined)).toBe(1);
    expect(form3820CopyCount(own)).toBe(1);
    const k1 = { factKey: "k", passive: false };
    expect(form3820CopyCount({ ...own, highRoadPassThrough: [k1, k1] })).toBe(3);
  });

  it("Schedule CA (540) takes line 6 off the Schedule C deductions and line 7 off the K-1's", () => {
    const result = evaluate(base.facts);
    expect(result.value("schedule-ca", "0.line.b3_additions")).toBe(74121);
    expect(result.value("schedule-ca", "0.line.b5_additions")).toBe(3413);
  });

  it("FTB 4197's CBIS row reads line 6 and line 10a", () => {
    const result = evaluate(base.facts);
    // Column (b), California amounts: Schedule C lines 28 + 30 (662,622) less line 6.
    expect(result.value("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(662622 - 74121);
    expect(result.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(74121);
    expect(result.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(
      result.line("0.line.10a_credit_claimed"),
    );
  });

  it("FTB 3548's credit (205) takes the Section A2 line after code 246", () => {
    const facts = [...base.facts, row("other", CA_DISABLED_ACCESS_KEYS.carryover, 500)];
    const result = evaluate(facts);
    expect(result.files("form-3548")).toBe(true);
    expect(result.value("schedule-p", "2.part3.6_credit_code")).toBe("246");
    expect(result.value("schedule-p", "2.part3.7_credit_code")).toBe("205");
    // The tax over TMT is used up on line 6, so code 205 carries over whole.
    expect(result.value("schedule-p", "2.part3.7_credit_used_col_b")).toBe(0);
  });
});

describe("FTB 3820 gaps", () => {
  it("a Worksheet I period outside 2025 is a named gap", () => {
    const key = makeCaHighRoadCannabisCompensationFactKey("next-year");
    const result = evaluate([
      ...base.facts,
      row("self_employment", key, {
        employeeName: "Next Year",
        periodStart: "2026-01-01",
        periodEnd: "2026-03-31",
        hours: 500,
        wages: 15000,
      }),
    ]);
    const line1 = result.field(
      "form-3820",
      "0.line.1_qualified_employment_compensation_expenditures",
    );
    expect(isGap(line1)).toBe(true);
    expect(reasonOf(line1)).toContain("calendar year 2025");
  });

  it("a disregarded single member LLC is a named gap on line 10a", () => {
    const line = evaluate(withBusiness({ throughDisregardedSmllc: true })).field(
      "form-3820",
      "0.line.10a_credit_claimed",
    );
    expect(isGap(line)).toBe(true);
    expect(reasonOf(line)).toContain("single member LLC");
  });

  it("a passive K-1 credit is a named gap", () => {
    const facts = base.facts.map((each) =>
      isCaHighRoadCannabisPassThroughFactKey(each.key)
        ? { ...each, value: { ...(each.value as object), passiveActivity: true } }
        : each,
    );
    expect(reasonOf(evaluate(facts).field("form-3820", "0.line.10a_credit_claimed"))).toContain(
      "FTB 3801-CR",
    );
  });
});

describe("FTB 3820: no facts, nothing changes", () => {
  it("without the facts the credit leaves no trace, and the federal return is the same", () => {
    const withCredit = evaluate(base.facts);
    const none = evaluate(withoutHighRoad);
    expect(none.files("form-3820")).toBe(false);
    expect(none.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(none.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
    expect(none.value("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(662622);
    expect(none.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(0);
    expect(none.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(0);
    expect(none.value("form-540", "line.43_credit_code")).toBe("187");
    // California AGI moves by exactly the two reductions, lines 6 and 7.
    const agi = (result: typeof none) => result.value("form-540", "line.17_ca_agi") as number;
    expect(agi(withCredit) - agi(none)).toBe(74121 + 3413);
    const federal = [...withCredit.all.entries()].filter(([id]) => id.startsWith("form-1040."));
    for (const [id, result] of federal) expect(none.all.get(id)).toBe(result);
  });
});
