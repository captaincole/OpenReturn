/*
 * FTB 3821 on a whole return: who files, what it asks, the second form (a
 * K-1's), line 5a from Schedule P (540) Section A2, the gaps, FTB 4197's
 * CBIS row, and "no facts, nothing changes". The synthetic rolan scenario
 * is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../../src/engine.js";
import {
  CA_CANNABIS_EQUITY_KEYS,
  CA_FILING_STATUS_KEY,
  CA_HOMELESS_HIRING_KEYS,
  CA_PRISON_INMATE_LABOR_KEYS,
  isCaCannabisEquityPassThroughFactKey,
  makeCaCannabisActivityFactKey,
  makeCaCannabisEquityPassThroughFactKey,
  makeCaFilmCreditFactKey,
  makeOtherStateTaxFactKey,
  SPOUSE_KEYS,
  type CaFilmCreditFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { catalog, getFormSpec } from "../../../../../src/registry.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { EVENTS_ID, EVENTS_KEY } from "../../../../scenarios/synthetic/rolan/facts.js";
import { rolanScenario as base } from "../../../../scenarios/synthetic/rolan/index.js";

const LICENSEE = CA_CANNABIS_EQUITY_KEYS.licensee;
const CARRYOVER = CA_CANNABIS_EQUITY_KEYS.carryover;
const TIDE = makeCaCannabisEquityPassThroughFactKey("emerald-tide");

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

const isEquityKey = (key: string) =>
  key === LICENSEE || key === CARRYOVER || isCaCannabisEquityPassThroughFactKey(key);
const withoutEquity = base.facts.filter((each) => !isEquityKey(each.key));
const without = (...keys: string[]) => base.facts.filter((each) => !keys.includes(each.key));
const replaced = (key: string, value: unknown) =>
  base.facts.map((each) => (each.key === key ? { ...each, value } : each));
const licensee = base.facts.find((each) => each.key === LICENSEE)!.value as object;
const tide = base.facts.find((each) => each.key === TIDE)!.value as object;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3821-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-3821", `0.line.${id}`);
  const missing = result.forms.get("form-3821")?.missingInputs ?? [];
  return { result, files, field, value, line, missing };
}

/* A later copy, evaluated as the renderer does: the other forms' settled lines (render/renderCopies.ts). */
function copyLines(run: ReturnType<typeof evaluate>, index: number) {
  const spec = getFormSpec("form-3821");
  const shared: EvaluateFormSharedState = {
    fieldResults: new Map(),
    formMustFiles: new Map(),
    settling: true,
  };
  for (const [formId, form] of run.result.forms) {
    shared.formMustFiles.set(formId, form.mustFile);
    if (formId === "form-3821") continue;
    for (const each of form.fields) shared.fieldResults.set(each.fieldId, each.result);
  }
  const ctx = {
    ...run.result.ctx,
    filingInfo: spec.copies!.select(run.result.ctx.filingInfo, index),
  };
  const form = evaluateForm(spec.formId, ctx, catalog, shared);
  return (id: string) => {
    const found = form.fields.find((each) => each.fieldId === `form-3821.0.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3821 who files", () => {
  it("files with rolan's facts, attaches Schedule P (540) and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3821")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("does not file with no FTB 3821 facts; Schedule P (540) and Form 540 line 43 take nothing", () => {
    const run = evaluate(withoutEquity);
    expect(run.files("form-3821")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(12088);
    expect(run.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(0);
    expect(run.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(0);
  });

  it("the explicit decision wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_3821", false));
    expect(run.files("form-3821")).toBe(false);
  });

  it("a license with no fee relief this year and no carryover files nothing", () => {
    const facts = [
      ...without(TIDE, CARRYOVER, LICENSEE),
      row("state_local_tax", LICENSEE, { ...licensee, feeReliefApprovedForPeriod: false }),
      row("other", CARRYOVER, 0),
    ];
    expect(evaluate(facts).files("form-3821")).toBe(false);
  });

  it("a carryover alone files the own form, line 1 blank, and asks for Part I", () => {
    const run = evaluate([...without(TIDE, LICENSEE)]);
    expect(run.files("form-3821")).toBe(true);
    expect(run.missing).toEqual([LICENSEE]);
    expect(run.line("1_credit_amount")).toBeUndefined();
    expect(run.line("3_credit_carryover_prior_year")).toBe(1800);
    expect(run.line("4_total_available_credit")).toBe(1800);
    expect(run.line("5a_credit_claimed")).toBe(1800);
    expect(run.line("6_credit_carryover_future_years")).toBe(0);
  });
});

describe("FTB 3821 asks", () => {
  it("the carryover of the own form, and lines 3 to 6 wait", () => {
    const run = evaluate(without(CARRYOVER));
    expect(run.missing).toEqual([CARRYOVER]);
    expect(run.line("1_credit_amount")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBeUndefined();
  });

  it("a K-1 whose credit is not stated", () => {
    const run = evaluate(replaced(TIDE, { ...tide, credit: undefined }));
    expect(run.missing).toEqual([TIDE]);
  });

  it("a license whose approval is not answered", () => {
    const run = evaluate(replaced(LICENSEE, { ...licensee, feeReliefApprovedForPeriod: "yes" }));
    expect(run.missing).toEqual([LICENSEE]);
  });

  it("a license with no approval answer and a carryover of 0 still files, asks, and the credit waits", () => {
    const facts = [
      ...without(TIDE, CARRYOVER, LICENSEE),
      row("state_local_tax", LICENSEE, { ...licensee, feeReliefApprovedForPeriod: undefined }),
      row("other", CARRYOVER, 0),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3821")).toBe(true);
    expect(run.missing).toEqual([LICENSEE]);
    expect(run.line("1_credit_amount")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBeUndefined();
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.48_tax_after_credits")).toBeUndefined();
  });
});

describe("FTB 3821 lines and copies", () => {
  it("the own form: $10,000, the carryover, and line 5a from Schedule P (540) line 6", () => {
    const run = evaluate(base.facts);
    expect(run.line("a_business_name_on_license")).toBe("Quillfeather Gatherings");
    expect(run.line("1_credit_amount")).toBe(10000);
    expect(run.line("2_pass_through_credit_k1")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(11800);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("247");
    expect(run.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(14700);
    expect(run.line("5a_credit_claimed")).toBe(6287);
    expect(run.line("6_credit_carryover_future_years")).toBe(5513);
  });

  it("the K-1's form is the second copy: line 2, its carryover, nothing claimed", () => {
    const run = evaluate(base.facts);
    expect(getFormSpec("form-3821").copies!.count(run.result.ctx.filingInfo)).toBe(2);
    const second = copyLines(run, 1);
    expect(second("line.a_business_name_on_license")).toBe("Emerald Tide Collective LP");
    expect(second("line.b_dcc_license_number")).toBe("C11-0000821-LIC");
    expect(second("line.1_credit_amount")).toBeUndefined();
    expect(second("line.2_pass_through_credit_k1")).toBe(2500);
    expect(second("line.3_credit_carryover_prior_year")).toBe(400);
    expect(second("line.4_total_available_credit")).toBe(2900);
    expect(second("line.5a_credit_claimed")).toBe(0);
    expect(second("line.5b_total_credit_assigned")).toBe(0);
    expect(second("line.6_credit_carryover_future_years")).toBe(2900);
  });

  it("the lines 5a of all forms add to Schedule P (540) column (b), and lines 6 to column (d)", () => {
    const facts = [
      ...without(LICENSEE, CARRYOVER),
      row("state_local_tax", LICENSEE, { ...licensee, feeReliefApprovedForPeriod: false }),
      row("other", CARRYOVER, 4000),
    ];
    const run = evaluate(facts);
    const second = copyLines(run, 1);
    expect(run.line("5a_credit_claimed")).toBe(4000);
    expect(second("line.5a_credit_claimed")).toBe(2287);
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(4000 + 2287);
    expect(second("line.6_credit_carryover_future_years")).toBe(613);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(613);
  });

  it("Form 540 line 43 names the credit; the tax does not fall below TMT", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-540", "line.43_credit_name")).toBe("Cannabis Equity Tax");
    expect(run.value("form-540", "line.43_credit_code")).toBe("247");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(6287);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(
      run.value("schedule-p", "1.line.24_tentative_minimum_tax"),
    );
  });
});

describe("FTB 3821 gaps", () => {
  it("a license held by a disregarded single member LLC", () => {
    const run = evaluate(replaced(LICENSEE, { ...licensee, throughDisregardedSmllc: true }));
    expect(isGap(run.field("form-3821", "0.line.5a_credit_claimed"))).toBe(true);
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).toContain("single member");
  });

  it("Schedule P (540) decided not to file, though the credit attaches it", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_schedule_p", false));
    expect(reasonOf(run.field("form-3821", "0.line.5a_credit_claimed"))).toContain("Schedule P");
  });
});

describe("FTB 4197 reads FTB 3821", () => {
  it("the CBIS row's columns (c) and (d) are FTB 3821 line 1 and the own form's line 5a", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(10000);
    expect(run.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(6287);
  });

  it("another credit stated for the activity adds to column (c), and column (d) stays a gap", () => {
    const key = makeCaCannabisActivityFactKey(EVENTS_ID);
    const run = evaluate(replaced(key, { businessKey: EVENTS_KEY, creditsGenerated: 500 }));
    expect(run.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(10500);
    expect(isGap(run.field("form-4197", "0.part1.1_credits_claimed_used_col_d"))).toBe(true);
  });

  it("an own form with only a carryover: column (c) 0, column (d) the carryover used (::column-a::b03)", () => {
    const facts = [
      ...without(TIDE, LICENSEE),
      row("state_local_tax", LICENSEE, { ...licensee, feeReliefApprovedForPeriod: false }),
    ];
    const run = evaluate(facts);
    expect(run.line("5a_credit_claimed")).toBe(1800);
    expect(run.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(0);
    expect(run.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(1800);
  });
});

describe("Schedule S line 2 with FTB 3821", () => {
  const otherState = row("state_local_tax", makeOtherStateTaxFactKey("ny"), {
    state: "NY",
    items: [
      { description: "Wages earned in New York", californiaAmount: 6000, otherStateAmount: 6000 },
    ],
    taxPaid: 300,
    otherStateAdjustedGrossIncome: 6000,
  });

  it("is Form 540 line 35 less the code 247 credit used (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01)", () => {
    const run = evaluate([...base.facts, otherState]);
    expect(run.files("schedule-s")).toBe(true);
    const line35 = run.value("form-540", "line.35_total_tax_after_credits") as number;
    const used = run.value("form-3821", "0.line.5a_credit_claimed") as number;
    expect(used).toBeGreaterThan(0);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(line35 - used);
  });

  it("without FTB 3821 facts it is Form 540 line 35", () => {
    const run = evaluate([...withoutEquity, otherState]);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(
      run.value("form-540", "line.35_total_tax_after_credits"),
    );
  });
});

describe("law audit: 3821-F1 (RDP joint-return header name)", () => {
  it("prints both partners' names on a joint California RDP return filed single federally", () => {
    const facts: TaxFactRow[] = [
      ...base.facts,
      row("filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
      row("identity", SPOUSE_KEYS.firstName, "Morgan"),
      row("identity", SPOUSE_KEYS.lastName, "Quillfeather"),
    ];
    const run = evaluate(facts);
    expect(run.value("form-3821", "0.header.name_on_return")).toBe(
      "Rolan Quillfeather & Morgan Quillfeather",
    );
    expect(isGap(run.field("form-3821", "0.line.1_credit_amount"))).toBe(true);
  });
});

describe("law audit: 3821-F2 (Schedule P Section A2 line 9)", () => {
  it("claims code 247 on Schedule P (540) Section A2 line 9 when three credits precede it", () => {
    const film = (
      certificateNumber: number,
      carryoverFromPriorYear: number,
    ): CaFilmCreditFactValue => ({
      certificateNumber,
      yearIssued: 2023,
      copyrightRegistrationNumber: `PAu-${certificateNumber}`,
      source: "generated",
      credit: 0,
      carryoverFromPriorYear,
    });
    const facts: TaxFactRow[] = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("223");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("237");
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("244");
    expect(run.value("schedule-p", "2.part3.9_credit_code")).toBe("247");
    expect(run.value("schedule-p", "2.part3.9_credit_amount_col_a")).toBe(14700);
    expect(run.value("schedule-p", "2.part3.9_credit_used_col_b")).toBe(5687);
    expect(run.line("5a_credit_claimed")).toBe(5687);
    expect(run.line("6_credit_carryover_future_years")).toBe(6113);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(6287);
  });
});

describe("law audit: 3821-F3 ($5,000,000 business credit limitation)", () => {
  const portW2 = base.facts.find((fact) => fact.category === "wages")!;
  const highIncomeFacts: TaxFactRow[] = base.facts.map((fact) =>
    fact === portW2
      ? { ...portW2, value: { ...(portW2.value as object), box1: 150_000_000, box16: 150_000_000 } }
      : fact,
  );

  it("claims code 247 with line 5c = 0 when Form 540 line 35 exceeds $5,000,000 but the cap does not bind", () => {
    const run = evaluate(highIncomeFacts);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBeGreaterThan(5_000_000);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("247");
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(14700);
    expect(run.line("5a_credit_claimed")).toBe(11800);
    expect(run.line("5c_credit_elected_refundable")).toBe(0);
    expect(run.line("6_credit_carryover_future_years")).toBe(0);
    const second = copyLines(run, 1);
    expect(second("line.5a_credit_claimed")).toBe(2900);
    expect(second("line.5c_credit_elected_refundable")).toBe(0);
    expect(second("line.6_credit_carryover_future_years")).toBe(0);
    expect(run.value("form-540", "line.43_credit_amount")).toBe(14700);
  });

  it("reports line 5c as a gap only when Schedule P disallows code 247 under the $5,000,000 cap", () => {
    const bindingFacts: TaxFactRow[] = [
      ...highIncomeFacts,
      row("state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.carryover, 5_000_000),
      row("state_local_tax", CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, { wages: 0 }),
    ];
    const run = evaluate(bindingFacts);
    expect(run.value("schedule-p", "1.part3.4_prison_inmate_labor_credit_col_b")).toBe(5_000_000);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("247");
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(0);
    expect(run.line("5a_credit_claimed")).toBe(0);
    expect(isGap(run.field("form-3821", "0.line.5c_credit_elected_refundable"))).toBe(true);
    expect(isGap(run.field("form-3821", "0.line.6_credit_carryover_future_years"))).toBe(true);
  });
});
