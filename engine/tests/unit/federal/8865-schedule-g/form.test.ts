/*
 * Schedule G (Form 8865) on a whole return: who files, one copy per
 * partnership, the answers it waits for, the gaps, and that nothing reaches
 * the individual's own forms. The synthetic jheran scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipScheduleGKey,
  makeForeignPartnershipStatementsKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipScheduleGFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8865ScheduleGInfo } from "../../../../src/federal/8865-schedule-g/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { jheranScenario as base } from "../../../scenarios/synthetic/jheran/index.js";

const FORM = "form-8865-schedule-g";
const DECISION = "decisions.scope.must_file_8865_schedule_g";
const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("tamarind");
const SCHEDULE_KEY = makeForeignPartnershipScheduleGKey("tamarind");
const partnershipRow = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const scheduleRow = base.facts.find((fact) => fact.key === SCHEDULE_KEY)!;
const partnershipValue = partnershipRow.value as ForeignPartnershipFactValue;
const scheduleValue = scheduleRow.value as ForeignPartnershipScheduleGFactValue;
const withoutSchedule = base.facts.filter((fact) => fact.key !== SCHEDULE_KEY);
const withoutPartnership = base.facts.filter(
  (fact) => !fact.key.startsWith("foreign_partnership."),
);

const replaced = (key: string, value: unknown): TaxFactRow[] =>
  base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));
const withSchedule = (value: Partial<ForeignPartnershipScheduleGFactValue>) =>
  replaced(SCHEDULE_KEY, { ...scheduleValue, ...value });
const withPartnership = (value: Partial<ForeignPartnershipFactValue>) =>
  replaced(PARTNERSHIP_KEY, { ...partnershipValue, ...value });

const decided = (value: boolean): AIDecisionRow => ({
  ...base.decisions[0],
  id: "d-8865-schedule-g",
  decisionKey: DECISION,
  decision: value,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-g-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string) => form(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`);
  const fieldsOf = (formId: string) =>
    Object.fromEntries((form(formId)?.fields ?? []).map((each) => [each.fieldId, each.result]));
  return { result, form, files, field, fieldsOf, pending: pendingInputs(result) };
}

describe("Schedule G who files (schedule-g-form-8865-statement::b01)", () => {
  it("files from the partnership's answers, with no decision, and waits for nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending.pendingFacts).not.toContain(SCHEDULE_KEY);
    expect(run.field("0.part2.total_col_b")?.result).toMatchObject({ ok: true, value: 3004961 });
  });

  it("with no partnership fact and no decision, it does not file and asks nothing", () => {
    const run = evaluate(withoutPartnership);
    expect(run.files(FORM)).toBe(false);
    expect(run.pending.pendingDecisions).not.toContain(DECISION);
  });

  it("a filer who is not the U.S. transferor does not file it", () => {
    const run = evaluate(
      withPartnership({
        interest: { ...partnershipValue.interest, section721cTransferor: false },
      }),
    );
    expect(run.files(FORM)).toBe(false);
  });

  it("a year in which the method does not apply does not file it", () => {
    const facts = withPartnership({
      gainDeferral: { contributionThisYear: false, methodAppliedThisYear: false },
    });
    expect(evaluate(facts).files(FORM)).toBe(false);
  });

  it("a decision of false keeps it off the return", () => {
    expect(evaluate(base.facts, [...base.decisions, decided(false)]).files(FORM)).toBe(false);
  });

  it("the decision with no partnership makes every field unsupported", () => {
    const run = evaluate(withoutPartnership, [...base.decisions, decided(true)]);
    expect(run.files(FORM)).toBe(true);
    const results = run.form(FORM)!.fields.map((each) => each.result);
    expect(results.every((each) => !each.ok && "unsupported" in each)).toBe(true);
  });
});

describe("Schedule G waits for its answers", () => {
  it("with no Schedule G fact the lines are blank, the header prints, and the fact is pending", () => {
    const run = evaluate(withoutSchedule);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending.pendingFacts).toContain(SCHEDULE_KEY);
    expect(run.field("0.header.partnership_name")?.result).toMatchObject({
      ok: true,
      value: "Tamarind Optics Partners LP",
    });
    expect(run.field("0.part1.1_col_6c")?.result.ok).toBe(false);
    expect(run.field("0.part1.1_col_6c")?.result).not.toHaveProperty("unsupported");
  });

  it("a 7a 'Yes' with no 7b answer waits on the fact", () => {
    const run = evaluate(withSchedule({ incomeRemainedEffectivelyConnected: undefined }));
    expect(run.pending.pendingFacts).toContain(SCHEDULE_KEY);
  });

  it("a 7a 'No' leaves 7b blank and waits for nothing", () => {
    const run = evaluate(
      withSchedule({ treatyWaiverFiled: false, incomeRemainedEffectivelyConnected: undefined }),
    );
    expect(run.pending.pendingFacts).not.toContain(SCHEDULE_KEY);
    expect(run.field("1.part5.7a_treaty_waiver_filed_no")?.result).toMatchObject({ value: true });
    expect(run.field("1.part5.7b_effectively_connected_income_yes")?.result.ok).toBe(false);
    expect(run.field("1.part5.7b_effectively_connected_income_no")?.result.ok).toBe(false);
  });

  it("property contributed before 2025 needs its remaining built-in gain at the start", () => {
    const properties = scheduleValue.properties.map((each) =>
      each.contributionYear < 2025 ? { ...each, remainingGainAtStart: undefined } : each,
    );
    expect(evaluate(withSchedule({ properties })).pending.pendingFacts).toContain(SCHEDULE_KEY);
  });

  it("column 7(d) needs the percentage of the interest disposed of (s1.721(c)-5::f)", () => {
    const missing = scheduleValue.properties.map((each) =>
      each.events?.taxDisposition ? { ...each, interestDisposedPercent: undefined } : each,
    );
    expect(evaluate(withSchedule({ properties: missing })).pending.pendingFacts).toContain(
      SCHEDULE_KEY,
    );
    const whole = scheduleValue.properties.map((each) =>
      each.events?.taxDisposition ? { ...each, interestDisposedPercent: 100 } : each,
    );
    expect(evaluate(withSchedule({ properties: whole })).pending.pendingFacts).toContain(
      SCHEDULE_KEY,
    );
  });

  it("property with a recovery period needs its book and tax cost recovery", () => {
    const properties = scheduleValue.properties.map((each) =>
      each.recoveryPeriod ? { ...each, costRecovery: undefined } : each,
    );
    expect(evaluate(withSchedule({ properties })).pending.pendingFacts).toContain(SCHEDULE_KEY);
  });
});

describe("Schedule G gaps", () => {
  it("more than four properties fill line 4a, add them to the totals, and make Part VI row 1 a gap", () => {
    const extra = {
      ...scheduleValue.properties[2],
      description: "Second parcel",
      fairMarketValue: 400000,
    };
    const run = evaluate(withSchedule({ properties: [...scheduleValue.properties, extra] }));
    expect(run.field("0.part1.4a_col_6a")?.result).toMatchObject({ ok: true, value: 400000 });
    expect(run.field("0.part1.4a_col_6c")?.result).toMatchObject({ ok: true, value: 150000 });
    expect(run.field("0.part1.4a_col_7e")?.result).toMatchObject({ ok: true, value: true });
    expect(run.field("0.part2.total_col_a")?.result).toMatchObject({ value: 4220385 });
    expect(run.field("1.part6.row_1_supplemental_information")?.result).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("a property with no built-in gain makes the lines unsupported", () => {
    const properties = [{ ...scheduleValue.properties[0], basis: 900000 }];
    const run = evaluate(withSchedule({ properties }));
    expect(run.field("0.part1.1_col_6a")?.result).toMatchObject({ ok: false, unsupported: true });
    expect(run.field("0.header.partnership_name")?.result.ok).toBe(true);
  });
});

describe("Schedule G copies (part-i::b02: one Schedule G for each partnership)", () => {
  it("two partnerships that need it make two copies, in the order recorded", () => {
    const second = {
      ...partnershipRow,
      id: "f-second",
      key: makeForeignPartnershipFactKey("second"),
    };
    const secondStatements = {
      ...base.facts.find((fact) => fact.key === makeForeignPartnershipStatementsKey("tamarind"))!,
      id: "f-second-statements",
      key: makeForeignPartnershipStatementsKey("second"),
    };
    const facts = [...base.facts, second, secondStatements];
    const info = resolve8865ScheduleGInfo(makeResolverInputs({ facts, decisions: [] }));
    expect(info.form8865ScheduleGCopies?.map((copy) => copy.slug)).toEqual(["tamarind", "second"]);
    expect(info.form8865ScheduleGCopies?.[1].schedule).toBeUndefined();
    expect(info.missingInputs?.[FORM]).toEqual([makeForeignPartnershipScheduleGKey("second")]);
  });
});

describe("Schedule G reaches none of the individual's forms", () => {
  it("every Form 1040 field is the same with and without the Schedule G fact", () => {
    expect(evaluate(base.facts).fieldsOf("form-1040")).toEqual(
      evaluate(withoutSchedule).fieldsOf("form-1040"),
    );
  });
});
