/*
 * FTB 3554 on a whole return: who files, what it asks, line 25a's limit, the
 * header, Schedule P (540) Section A2 and its order, Form 540 lines 43 and 63
 * and "no facts, nothing changes". The synthetic bodewhin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  isCaNewEmploymentPassThroughFactKey,
  isOtherStateTaxFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  newEmploymentCreditOffered,
  newEmploymentReturnGap,
} from "../../../../../src/state/ca/3554/creditUsed.js";
import type { Form3554FilingInfo } from "../../../../../src/state/ca/3554/filingInfo.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { bodewhinScenario as base } from "../../../../scenarios/synthetic/bodewhin/index.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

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

const isNewEmploymentKey = (key: string) =>
  Object.values(CA_NEW_EMPLOYMENT_KEYS).includes(key as never) ||
  isCaNewEmploymentPassThroughFactKey(key);

const without = (test: (key: string) => boolean, facts = base.facts) =>
  facts.filter((fact) => !test(fact.key));

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3554-test", taxYear: base.taxYear },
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
  return {
    files,
    field,
    value,
    line: (id: string) => value("form-3554", `0.line.${id}`),
    header: (id: string) => value("form-3554", `0.header.${id}`),
    form540: (id: string) => value("form-540", `line.${id}`),
    scheduleP: (id: string) => value("schedule-p", `2.part3.${id}`),
    missing: result.forms.get("form-3554")?.missingInputs ?? [],
  };
}

describe("FTB 3554 on bodewhin's return", () => {
  const run = evaluate(base.facts);

  it("files with Schedule P (540), which a Section A2 credit attaches", () => {
    expect(run.files("form-3554")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("line 25a is Schedule P (540) line 6 column (b), and line 26 carries the rest", () => {
    expect(run.scheduleP("6_credit_code")).toBe("234");
    expect(run.scheduleP("6_credit_amount_col_a")).toBe(8818);
    expect(run.line("25a_credit_claimed")).toBe(run.scheduleP("6_credit_used_col_b"));
    expect(run.line("25a_credit_claimed")).toBe(5881);
    expect(run.line("26_credit_carryover_future_years")).toBe(2937);
    expect(run.scheduleP("6_credit_carryover_col_d")).toBe(2937);
  });

  it("Form 540 line 43 takes the credit and line 63 the recapture", () => {
    expect(run.form540("43_credit_code")).toBe("234");
    expect(run.form540("43_credit_amount")).toBe(5881);
    expect(run.form540("63_other_taxes_credit_recapture")).toBe(640);
    expect(run.form540("64_total_tax")).toBe(4567 + 640);
  });
});

describe("FTB 3554: who files and what it asks", () => {
  it("with no New Employment Credit facts, nothing changes", () => {
    const run = evaluate(without(isNewEmploymentKey));
    expect(run.files("form-3554")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.field("form-540", "line.43_credit_amount")).toMatchObject({ unsupported: true });
    expect(run.form540("63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.form540("48_tax_after_credits")).toBe(run.form540("35_total_tax_after_credits"));
  });

  it("the explicit decision false keeps it off the return", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3554", false)];
    const run = evaluate(base.facts, decisions);
    expect(run.files("form-3554")).toBe(false);
    expect(run.form540("63_other_taxes_credit_recapture")).toBeUndefined();
  });

  it("asks for the carryover and the recapture; line 64 waits for the recapture", () => {
    const facts = without(
      (key) => key === CA_NEW_EMPLOYMENT_KEYS.carryover || key === CA_NEW_EMPLOYMENT_KEYS.recapture,
    );
    const run = evaluate(facts);
    expect(run.missing).toEqual([
      CA_NEW_EMPLOYMENT_KEYS.carryover,
      CA_NEW_EMPLOYMENT_KEYS.recapture,
    ]);
    expect(run.line("24_total_available_credit")).toBeUndefined();
    expect(run.form540("64_total_tax")).toBeUndefined();
  });

  it("an incomplete business waits and is asked again", () => {
    const facts = [
      ...without((key) => key === CA_NEW_EMPLOYMENT_KEYS.business),
      row("self_employment", CA_NEW_EMPLOYMENT_KEYS.business, { owner: "taxpayer" }),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3554")).toBe(true);
    expect(run.missing).toContain(CA_NEW_EMPLOYMENT_KEYS.business);
    expect(run.line("21_credit_generated")).toBeUndefined();
    expect(run.line("24_total_available_credit")).toBeUndefined();
  });

  it("a recapture alone files the form for Part III, with no credit to attach Schedule P (540)", () => {
    const facts = [
      ...without(isNewEmploymentKey),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 0),
      row("other", CA_NEW_EMPLOYMENT_KEYS.recapture, 900),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3554")).toBe(true);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.line("24_total_available_credit")).toBe(0);
    expect(run.line("25a_credit_claimed")).toBe(0);
    expect(run.line("27_credit_recapture")).toBe(900);
    expect(run.form540("63_other_taxes_credit_recapture")).toBe(900);
  });

  it("a K-1 credit alone names the entity as the taxpayer generating the credit", () => {
    const facts = without((key) => key === CA_NEW_EMPLOYMENT_KEYS.business);
    const run = evaluate(facts);
    expect(run.header("generating_taxpayer_name")).toBe("Sycamore Tool Partners LP");
    expect(run.header("generating_id_number_type")).toBe("fein");
    expect(run.header("generating_id_number")).toBe("84-3916622");
    expect(run.header("a_tentative_credit_reservation")).toBeUndefined();
    expect(run.line("21_credit_generated")).toBeUndefined();
    expect(run.line("24_total_available_credit")).toBe(812 + 1500);
  });
});

describe("FTB 3554 in Schedule P (540) Section A2", () => {
  it("comes before FTB 3548's disabled access credit (the DECISION in 3554/creditUsed.ts)", () => {
    const facts = [...base.facts, row("other", CA_DISABLED_ACCESS_KEYS.carryover, 100)];
    const run = evaluate(facts);
    expect(run.files("form-3548")).toBe(true);
    expect(run.scheduleP("6_credit_code")).toBe("234");
    expect(run.scheduleP("7_credit_code")).toBe("205");
    // The tax over TMT is used up on line 6, so line 7 takes nothing and carries all.
    expect(run.scheduleP("7_credit_used_col_b")).toBe(0);
    expect(run.value("form-3548", "0.line.9a_credit_claimed")).toBe(0);
    expect(run.form540("43_credit_code")).toBe("234");
  });

  it("is a named gap on a Form 540NR return and above $5,000,000 of tax", () => {
    const info = (mustFile: string[]): Form3554FilingInfo => ({
      mustFile: Object.fromEntries(
        mustFile.map((id) => [id, { decisionKey: "t", value: true, derivation: undefined }]),
      ),
      form3554: { businessStated: false, passThroughRows: [], carryover: 100, recapture: 0 },
    });
    expect(newEmploymentReturnGap(info(["form-3554", "form-540nr"]))).toMatchObject({
      unsupported: true,
    });
    const offered = newEmploymentCreditOffered(() => 6_000_000, info(["form-3554", "form-540"]));
    expect(offered).toMatchObject({ unsupported: true });
    expect(newEmploymentCreditOffered(() => 10_000, info(["form-3554", "form-540"]))).toBe(100);
  });
});

describe("FTB 3554 and Schedule S (540) line 2", () => {
  /*
   * Line 2: "Residents – Form 540, line 48 (without other state tax credit and
   * PTE elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01),
   * so the New Employment Credit taken (line 25a) comes off Form 540 line 35.
   * bodewhin (line 35 $10,448, line 25a $5,881) with elyas's Massachusetts tax.
   */
  const withOtherState = [
    ...base.facts,
    ...elyas.facts.filter((fact) => isOtherStateTaxFactKey(fact.key)),
  ];

  it("line 2 is Form 540 line 35 less FTB 3554 line 25a", () => {
    const run = evaluate(withOtherState);
    expect(run.files("schedule-s")).toBe(true);
    expect(run.form540("35_total_tax_after_credits")).toBe(10_448);
    expect(run.line("25a_credit_claimed")).toBe(5_881);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(10_448 - 5_881);
  });

  it("with the credit not claimed, line 2 is line 35", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3554", false)];
    const run = evaluate(withOtherState, decisions);
    expect(run.files("form-3554")).toBe(false);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(10_448);
  });
});
