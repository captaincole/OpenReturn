/*
 * Form 3115 on a whole return: who files, the copies, the missing inputs,
 * the gaps, and where the 2025 part of each adjustment goes (Schedule C line
 * 6 and Part V, Schedule F lines 8 and 32, Schedule E line 19). The synthetic
 * scenarios gaebril (a business) and hadnan (a farm and a rental) are the bases.
 */

import { describe, expect, it } from "vitest";
import type { AccountingMethodChangeFactValue } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form3115FilingInfo } from "../../../../src/federal/3115/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { gaebrilScenario as gaebril } from "../../../scenarios/synthetic/gaebril/index.js";
import { hadnanScenario as hadnan } from "../../../scenarios/synthetic/hadnan/index.js";
import type { Scenario } from "../../../types.js";

const CHANGE_PREFIX = "accounting_method_change.";
const isChange = (fact: TaxFactRow) => fact.key.startsWith(CHANGE_PREFIX);

function evaluate(
  base: Scenario,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-3115-test", taxYear: base.taxYear },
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
  const missing = result.forms.get("form-3115")?.missingInputs ?? [];
  const copies = (result.filingInfo as Form3115FilingInfo).form3115Copies ?? [];
  return { files, field, value, missing, copies };
}

/* The base facts with each change fact's value changed by `edit` (undefined drops the fact). */
function withChanges(
  base: Scenario,
  edit: (
    value: AccountingMethodChangeFactValue,
    key: string,
  ) => AccountingMethodChangeFactValue | undefined,
): TaxFactRow[] {
  return base.facts.flatMap((fact) => {
    if (!isChange(fact)) return [fact];
    const value = edit(fact.value as AccountingMethodChangeFactValue, fact.key);
    return value === undefined ? [] : [{ ...fact, value }];
  });
}

const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("Form 3115 who files", () => {
  it("files one copy per change on the return", () => {
    const run = evaluate(gaebril, gaebril.facts);
    expect(run.files("form-3115")).toBe(true);
    expect(run.copies.map((copy) => copy.key)).toEqual(
      gaebril.facts.filter(isChange).map((fact) => fact.key),
    );
    expect(run.missing).toEqual([]);
  });

  it("does not file with no change, and the schedules are as stated", () => {
    const run = evaluate(
      gaebril,
      gaebril.facts.filter((fact) => !isChange(fact)),
    );
    expect(run.files("form-3115")).toBe(false);
    expect(run.value("schedule-c", "0.line.6")).toBeUndefined();
    expect(run.value("schedule-c", "0.line.27b")).toBe(1850);
    const farm = evaluate(
      hadnan,
      hadnan.facts.filter((fact) => !isChange(fact)),
    );
    expect(farm.value("schedule-f", "0.line.8_other_income")).toBeUndefined();
    expect(farm.value("schedule-f", "0.line.32b_other_expenses_amount")).toBeUndefined();
    expect(farm.value("schedule-e", "0.line.19_other_a")).toBeUndefined();
  });

  it("the explicit decision still wins", () => {
    const decisions = [
      ...gaebril.decisions,
      decision(gaebril, "decisions.scope.must_file_3115", false),
    ];
    expect(evaluate(gaebril, gaebril.facts, decisions).files("form-3115")).toBe(false);
  });

  it("a change that names no activity on the return is a missing input, and its adjustment waits", () => {
    const facts = withChanges(gaebril, (value, key) =>
      key.endsWith("cash-to-accrual") ? { ...value, activityKey: "business.unknown" } : value,
    );
    const run = evaluate(gaebril, facts);
    expect(run.missing).toEqual([`${CHANGE_PREFIX}cash-to-accrual`]);
    expect(run.copies).toHaveLength(2);
    expect(run.value("schedule-c", "0.line.6")).toBe(3000);
  });

  it("a change lacking an answer is a missing input", () => {
    const facts = withChanges(gaebril, (value, key) =>
      key.endsWith("contract-cost-allocation") ? { ...value, userFee: undefined } : value,
    );
    expect(evaluate(gaebril, facts).missing).toEqual([`${CHANGE_PREFIX}contract-cost-allocation`]);
  });
});

describe("Form 3115 on Schedule C", () => {
  const run = evaluate(gaebril, gaebril.facts);

  it("puts the positive 2025 parts on line 6: $60,000 / 4 and $12,000 / 4", () => {
    expect(run.value("form-3115", "3.line.26_section_481a_adjustment")).toBe(60000);
    expect(run.value("schedule-c", "0.line.6")).toBe(15000 + 3000);
  });

  it("puts the negative adjustment in Part V, in full", () => {
    expect(run.value("schedule-c", "1.line.48_description_2")).toBe(
      "Section 481(a) adjustment (Form 3115)",
    );
    expect(run.value("schedule-c", "1.line.48_amount_2")).toBe(8400);
    expect(run.value("schedule-c", "0.line.27b")).toBe(1850 + 8400);
  });

  it("a de minimis election takes the whole adjustment under $50,000 in 2025", () => {
    const facts = withChanges(gaebril, (value, key) =>
      key.endsWith("contract-cost-allocation")
        ? { ...value, fullAdjustmentElection: "de_minimis" }
        : value,
    );
    expect(evaluate(gaebril, facts).value("schedule-c", "0.line.6")).toBe(15000 + 12000);
  });

  it("under examination with no category that keeps 4 years, the positive adjustment is spread over 2", () => {
    const facts = withChanges(gaebril, (value, key) =>
      key.endsWith("contract-cost-allocation")
        ? { ...value, auditProtectionCategories: [] }
        : value,
    );
    expect(evaluate(gaebril, facts).value("schedule-c", "0.line.6")).toBe(15000 + 6000);
  });

  it("a cut-off change prints no line 26 and adds nothing", () => {
    const facts = withChanges(gaebril, (value) => ({ ...value, cutOffBasis: true }));
    const changed = evaluate(gaebril, facts);
    expect(changed.value("form-3115", "3.line.25_cut_off_basis_yes")).toBe(true);
    expect(changed.value("form-3115", "3.line.26_section_481a_adjustment")).toBeUndefined();
    expect(changed.value("form-3115", "3.line.27_remaining_prior_adjustment_no")).toBeUndefined();
    expect(changed.value("schedule-c", "0.line.6")).toBeUndefined();
  });
});

describe("Form 3115 on Schedules F and E", () => {
  const run = evaluate(hadnan, hadnan.facts);

  it("puts the accrual farm's positive parts and line 27 on Schedule F line 43", () => {
    expect(run.value("schedule-f", "1.line.43_other_income_accrual")).toBe(36000 + 2000);
    expect(run.value("schedule-f", "0.line.8_other_income")).toBeUndefined();
  });

  it("puts a cash farm's positive parts on Schedule F line 8", () => {
    const facts = hadnan.facts.map((fact) =>
      fact.category === "self_employment"
        ? {
            ...fact,
            value: { ...(fact.value as object), accountingMethod: "cash", inventory: undefined },
          }
        : fact,
    );
    const cash = evaluate(hadnan, facts);
    expect(cash.value("schedule-f", "0.line.8_other_income")).toBe(36000 + 2000);
    expect(cash.value("schedule-f", "0.line.9_gross_income")).toBe(224000);
  });

  it("puts the farm's negative adjustment on line 32", () => {
    expect(run.value("schedule-f", "0.line.32b_other_expenses_description")).toBe(
      "Section 481(a) adjustment (Form 3115)",
    );
    expect(run.value("schedule-f", "0.line.32b_other_expenses_amount")).toBe(6500);
  });

  it("puts the rental's negative adjustment on Schedule E line 19", () => {
    expect(run.value("schedule-e", "0.line.19_other_a")).toBe(5200);
    expect(run.value("schedule-e", "0.line.19_other_description")).toBe(
      "Section 481(a) adjustment (Form 3115)",
    );
  });

  it("a positive adjustment of a rental is a gap on its lines, never dropped", () => {
    const facts = withChanges(hadnan, (value, key) =>
      key.endsWith("rental-house-depreciation")
        ? { ...value, adjustmentComponents: [{ description: "x", amount: 5200 }] }
        : value,
    );
    const changed = evaluate(hadnan, facts);
    expect(isGap(changed.field("schedule-e", "0.line.21_income_or_loss_a"))).toBe(true);
    expect(changed.files("form-4562")).not.toBe(true);
  });
});

describe("Form 3115 printed lines", () => {
  it("a joint return's identification number is a gap: the box holds one number", () => {
    const decisions = gaebril.decisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? { ...each, decision: "married_filing_jointly" }
        : each,
    );
    const run = evaluate(gaebril, gaebril.facts, decisions);
    expect(isGap(run.field("form-3115", "0.header.filer_identification_number"))).toBe(true);
  });

  it("an automatic change with no DCN checks line 1b Other and prints its description", () => {
    const facts = withChanges(gaebril, (value, key) =>
      key.endsWith("cash-to-accrual")
        ? { ...value, dcns: undefined, otherAutomaticChange: "A change under Notice 20XX-1" }
        : value,
    );
    const run = evaluate(gaebril, facts);
    expect(run.missing).toEqual([]);
    expect(run.value("form-3115", "0.line.1b_other_checkbox")).toBe(true);
    expect(run.value("form-3115", "0.line.1b_other_description")).toBe(
      "A change under Notice 20XX-1",
    );
    expect(run.value("form-3115", "0.line.1a_dcn_1")).toBeUndefined();
  });

  it("Schedule E line 2 prints Yes with the Code section that capitalizes the depreciation", () => {
    const facts = withChanges(gaebril, (value) =>
      value.depreciation
        ? { ...value, depreciation: { ...value.depreciation, capitalizedUnderSection: "263A" } }
        : undefined,
    );
    const run = evaluate(gaebril, facts);
    expect(run.value("form-3115", "7.schede.2_capitalized_263a_yes")).toBe(true);
    expect(run.value("form-3115", "7.schede.2_capitalized_section")).toBe("263A");
  });

  it("prints line 7b's derived boxes: not under exam on gaebril's first change", () => {
    const run = evaluate(gaebril, gaebril.facts);
    expect(run.value("form-3115", "1.line.7b_not_under_exam")).toBe(true);
    expect(run.value("form-3115", "1.line.7b_audit_protection_end_of_exam")).toBe(false);
    expect(run.value("form-3115", "0.line.5_principal_method_change_no")).toBe(true);
    expect(run.value("form-3115", "1.line.13_overall_method_change_yes")).toBe(true);
  });
});
