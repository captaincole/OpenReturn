/*
 * FTB 3504 on a whole return: who files, the answers it waits for, the
 * Schedule CA (540) lines that take its amounts, and the cases the engine does
 * not print. The synthetic zarine scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_TRIBAL_MEMBER_KEYS,
  makeMiscIncomeFactKey,
  type CaTribalMemberFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { LINE_1A_SUBTRACTIONS_GAP } from "../../../../../src/state/ca/schedule-ca/tribalExemption.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { zarineScenario as base } from "../../../../scenarios/synthetic/zarine/index.js";

const KEY = CA_TRIBAL_MEMBER_KEYS.taxpayer;
const template = base.facts.find((fact) => fact.key === KEY)!;
const baseValue = template.value as CaTribalMemberFactValue;
const otherFacts = base.facts.filter((fact) => fact.key !== KEY);

const member = (value: Partial<CaTribalMemberFactValue> = {}): TaxFactRow => ({
  ...template,
  value: { ...baseValue, ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3504-test", taxYear: base.taxYear },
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
  return { files, field, value, pending: pendingInputs(result) };
}

const CA_1A = "0.line.1a_subtractions";
const CA_1Z = "0.line.1z_subtractions";
const CA_8Z = "1.line.b8z_subtractions";
const CA_8Z_C = "1.line.b8z_additions";
const CA_8Z_TYPE = "1.line.b8z_income_type";
const CA_10 = "2.line.b10_subtractions";
const LINE_14 = "line.14_ca_adjustments_subtractions";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("FTB 3504 who files", () => {
  it("files with a stated certification, and Schedule CA takes the exempt amounts", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3504")).toBe(true);
    expect(run.value("schedule-ca", CA_1A)).toBe(51400);
    expect(run.value("schedule-ca", CA_1Z)).toBe(51400);
    expect(run.value("schedule-ca", CA_8Z)).toBe(16000);
    expect(run.value("schedule-ca", CA_10)).toBe(67400);
    expect(run.value("form-540", LINE_14)).toBe(67400);
    expect(run.pending.pendingFacts).not.toContain(KEY);
  });

  it("does not file without a certification, and Schedule CA keeps its earlier rules", () => {
    const run = evaluate(otherFacts);
    expect(run.files("form-3504")).toBe(false);
    expect(run.field("schedule-ca", CA_1A)).toMatchObject({
      ...UNSUPPORTED,
      reason: LINE_1A_SUBTRACTIONS_GAP,
    });
    expect(run.field("schedule-ca", CA_1Z)).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-ca", CA_8Z)).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-ca", CA_8Z_C)).toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-ca", CA_8Z_TYPE)).toBe("Form 1099-MISC");
    expect(run.value("form-540", LINE_14)).toBe(0);
  });

  it("follows the decision when it says no, and nothing is subtracted", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3504", false)];
    const run = evaluate(base.facts, decisions);
    expect(run.files("form-3504")).toBe(false);
    expect(run.value("form-540", LINE_14)).toBe(0);
  });

  it("asks for the certification when the decision files the form with none", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3504", true)];
    const run = evaluate(otherFacts, decisions);
    expect(run.files("form-3504")).toBe(true);
    expect(run.pending.pendingFacts).toContain(KEY);
  });

  it("does not file for a member of a tribe that is not a federally recognized California tribe", () => {
    const run = evaluate([...otherFacts, member({ federallyRecognizedCaliforniaTribe: false })]);
    expect(run.files("form-3504")).toBe(false);
    expect(run.value("form-540", LINE_14)).toBe(0);
  });

  it("leaves a spouse's certification out of a return that is not joint", () => {
    const spouse = { ...template, id: "f-spouse", key: CA_TRIBAL_MEMBER_KEYS.spouse };
    const run = evaluate([...otherFacts, spouse]);
    expect(run.files("form-3504")).toBe(false);
  });
});

describe("FTB 3504 waits", () => {
  it("asks for the designee, and Schedule CA still takes the amounts", () => {
    const run = evaluate([...otherFacts, member({ designee: undefined })]);
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.value("form-3504", "0.line.3_verifier_print_name")).toBeUndefined();
    expect(run.value("schedule-ca", CA_1A)).toBe(51400);
  });

  it("waits on Schedule CA while a line 4 row has no amount", () => {
    const exemptIncome = [
      { ...baseValue.exemptIncome[0]!, amount: undefined as unknown as number },
    ];
    const run = evaluate([...otherFacts, member({ exemptIncome })]);
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.field("schedule-ca", CA_1A)?.ok).toBe(false);
    expect(run.field("schedule-ca", CA_1A)).not.toMatchObject(UNSUPPORTED);
  });

  it("asks for the words of an 'other' income type", () => {
    const exemptIncome = [{ source: "Rancheria clinic", type: "other" as const, amount: 100 }];
    const run = evaluate([...otherFacts, member({ exemptIncome })]);
    expect(run.pending.pendingFacts).toContain(KEY);
  });
});

describe("FTB 3504 line 4 and Schedule CA", () => {
  it("leaves per capita income off when the member lives outside their own tribe's country", () => {
    const run = evaluate([...otherFacts, member({ residesInOwnTribesIndianCountry: false })]);
    expect(run.value("form-3504", "0.line.4_row3_exempt_amount_col_d")).toBeUndefined();
    expect(run.value("schedule-ca", CA_1A)).toBe(51400);
    expect(run.field("schedule-ca", CA_8Z)).toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-ca", CA_8Z_TYPE)).toBe("Form 1099-MISC");
    expect(run.value("form-540", LINE_14)).toBe(51400);
  });

  it("is a gap on line 8z when line 8z holds another amount too", () => {
    const extra: TaxFactRow = {
      ...template,
      id: "f-other-misc",
      category: "other",
      key: makeMiscIncomeFactKey("prize"),
      value: { payerName: "County fair", box3: 500 },
    };
    const run = evaluate([...base.facts, extra]);
    expect(run.field("schedule-ca", CA_8Z)).toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-ca", CA_1A)).toBe(51400);
  });

  it("takes only the qualifying part of a per capita payment, with its federal amount stated", () => {
    // Moved in during the year: $9,000 of the tribe's $16,000 1099-MISC qualifies (::line-8-other-income::b15).
    const partly = (federalAmount?: number) =>
      member({
        exemptIncome: [
          ...baseValue.exemptIncome.slice(0, 2),
          { ...baseValue.exemptIncome[2]!, amount: 9000, federalAmount },
        ],
      });
    const run = evaluate([...otherFacts, partly(16000)]);
    expect(run.value("form-3504", "0.line.4_row3_exempt_amount_col_d")).toBe(9000);
    expect(run.value("schedule-ca", CA_8Z)).toBe(9000);
    expect(run.value("schedule-ca", CA_8Z_TYPE)).toBe("Form 1099-MISC, FTB 3504");
    expect(run.value("schedule-ca", CA_10)).toBe(51400 + 9000);
    // With no federal amount the rest of line 8z column A is unknown: a gap.
    expect(evaluate([...otherFacts, partly()]).field("schedule-ca", CA_8Z)).toMatchObject(
      UNSUPPORTED,
    );
    // A federal amount below the qualifying part is asked again.
    expect(evaluate([...otherFacts, partly(8000)]).pending.pendingFacts).toContain(KEY);
  });

  it("is a gap on line 1a when the exempt wages are more than the federal wages", () => {
    const exemptIncome = [{ ...baseValue.exemptIncome[0]!, amount: 60000 }];
    const run = evaluate([...otherFacts, member({ exemptIncome })]);
    expect(run.field("schedule-ca", CA_1A)).toMatchObject(UNSUPPORTED);
  });

  it("is a gap on line 10 for other earned income, and column (c) prints its words", () => {
    const other = {
      source: "Rancheria clinic",
      type: "other" as const,
      description: "Professional fees",
      amount: 1200,
    };
    const run = evaluate([...otherFacts, member({ exemptIncome: [other] })]);
    expect(run.value("form-3504", "0.line.4_row1_income_type_col_c")).toBe("Professional fees");
    expect(run.value("form-3504", "0.line.4_row1_exempt_amount_col_d")).toBe(1200);
    expect(run.field("schedule-ca", CA_10)).toMatchObject(UNSUPPORTED);
  });

  it("makes line 4 a gap when there are more rows than the form's three", () => {
    const exemptIncome = [...baseValue.exemptIncome, { ...baseValue.exemptIncome[0]!, amount: 1 }];
    const run = evaluate([...otherFacts, member({ exemptIncome })]);
    expect(run.field("form-3504", "0.line.4_row1_exempt_amount_col_d")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-3504", "0.line.4_row3_exempt_income_source_col_a")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("leaves line 5 blank with no property outside Indian country", () => {
    const run = evaluate([...otherFacts, member({ propertiesOutsideIndianCountry: [] })]);
    expect(run.value("form-3504", "0.line.5_property1_physical_address")).toBeUndefined();
    expect(run.pending.pendingFacts).not.toContain(KEY);
  });

  it("prints every line 4 amount, and the Schedule CA lines add to their total", () => {
    const run = evaluate(base.facts);
    const rows = [1, 2, 3].map((row) =>
      run.value("form-3504", `0.line.4_row${row}_exempt_amount_col_d`),
    );
    expect(rows).toEqual([41800, 9600, 16000]);
    const total = (rows as number[]).reduce((all, each) => all + each, 0);
    expect(run.value("schedule-ca", CA_10)).toBe(total);
    expect(run.field("schedule-ca", CA_8Z_C)?.ok).toBe(false);
    expect(run.field("schedule-ca", CA_8Z_C)).not.toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-ca", CA_8Z_TYPE)).toBe("Form 1099-MISC, FTB 3504");
  });
});
