/*
 * Form 8962 line 11 takes Form 1095-A line 33, never the months: "Use the
 * amounts shown on Form 1095-A, line 33 (columns A, B, and C), for completing
 * line 11. Do not use monthly amounts" (irs-8962-inst-2025::sec::line-11::b01).
 * A line 33 column A or C left blank while the months show amounts is a
 * misread form: the return waits on the Form 1095-A, and no line reads the
 * blank as $0. The returns start from tcb-us-007 (an MFS filer who repays
 * $500 a month of advance payments, $6,000 on line 33 column C).
 */

import { describe, expect, it } from "vitest";
import {
  PREMIUM_TAX_CREDIT_KEYS,
  isMarketplaceCoverageFactKey,
  type MarketplaceCoverageAmounts,
  type MarketplaceCoverageFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { MARKETPLACE_COVERAGE } from "../../../scenarios/tcb-us-007/facts.js";
import { tcbUs007Scenario as base } from "../../../scenarios/tcb-us-007/index.js";

const coverageKey = base.facts.find((fact) => isMarketplaceCoverageFactKey(fact.key))!.key;

/* base's facts with the Form 1095-A replaced and the MFS exception answer changed. */
function facts(coverage: MarketplaceCoverageFactValue, mfsException?: boolean): TaxFactRow[] {
  return base.facts.map((fact) => {
    if (fact.key === coverageKey) return { ...fact, value: coverage };
    if (fact.key === PREMIUM_TAX_CREDIT_KEYS.mfsException && mfsException !== undefined)
      return { ...fact, value: mfsException };
    return fact;
  });
}

/* With no advance payments, Form 8962 files only when the taxpayer takes the credit. */
const takesCredit = decisionRow({
  userId: base.userId,
  taxYear: base.taxYear,
  key: "decisions.scope.must_file_8962",
  decision: true,
  rationale: "test: takes the premium tax credit",
});

function evaluate(rows: TaxFactRow[], extra: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: base.name, taxYear: base.taxYear },
    facts: rows,
    decisions: [...base.decisions, ...extra],
  });
  const line = (formId: string, fieldId: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((field) => field.fieldId === `${formId}.${fieldId}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    line8962: (name: string) => line("form-8962", `0.line.${name}`),
    line1040: (name: string) => line("form-1040", `line.${name}`),
    pendingFacts: pendingInputs(result).pendingFacts,
  };
}

const withAnnual = (annualTotals: MarketplaceCoverageAmounts): MarketplaceCoverageFactValue => ({
  ...MARKETPLACE_COVERAGE,
  annualTotals,
});

const { advancePayment: _advance, ...annualWithoutAdvance } = MARKETPLACE_COVERAGE.annualTotals;

describe("Form 8962 line 11 with a blank Form 1095-A line 33", () => {
  it("waits on the Form 1095-A when line 33 column C is blank and the months show advance payments", () => {
    const { line8962, line1040, pendingFacts } = evaluate(facts(withAnnual(annualWithoutAdvance)));
    expect(line8962("10_use_annual_calc_yes")).toBe(true);
    expect(line8962("11_col_f")).toBeUndefined();
    expect(line8962("25_advance_payment_ptc")).toBeUndefined();
    expect(line8962("29_excess_advance_ptc_repayment")).toBeUndefined();
    expect(line1040("37")).toBeUndefined();
    expect(pendingFacts).toContain(coverageKey);
  });

  it("waits on the Form 1095-A when line 33 column A is blank and the months show premiums", () => {
    const { enrollmentPremium: _premium, ...annual } = MARKETPLACE_COVERAGE.annualTotals;
    const { line8962, pendingFacts } = evaluate(facts(withAnnual(annual), true));
    expect(line8962("11_col_a")).toBeUndefined();
    expect(line8962("24_total_ptc")).toBeUndefined();
    expect(pendingFacts).toContain(coverageKey);
  });

  it("does not ask for a blank column A from an MFS filer without the exception (only column (f))", () => {
    const { enrollmentPremium: _premium, ...annual } = MARKETPLACE_COVERAGE.annualTotals;
    const { line8962, pendingFacts } = evaluate(facts(withAnnual(annual)));
    expect(line8962("11_col_f")).toBe(6000);
    expect(line8962("24_total_ptc")).toBe(0);
    expect(line8962("29_excess_advance_ptc_repayment")).toBe(6000);
    expect(pendingFacts).not.toContain(coverageKey);
  });

  it("still waits on a blank column C from an MFS filer without the exception", () => {
    const { line8962, pendingFacts } = evaluate(facts(withAnnual(annualWithoutAdvance), false));
    expect(line8962("11_col_f")).toBeUndefined();
    expect(pendingFacts).toContain(coverageKey);
  });

  it("reads a blank line 33 column C as $0 when no month shows an advance payment", () => {
    const months = MARKETPLACE_COVERAGE.months.map(({ advancePayment: _c, ...row }) => row);
    const coverage = { ...withAnnual(annualWithoutAdvance), months };
    const { line8962, pendingFacts } = evaluate(facts(coverage, true), [takesCredit]);
    expect(line8962("11_col_f")).toBe(0);
    expect(line8962("25_advance_payment_ptc")).toBe(0);
    expect(pendingFacts).not.toContain(coverageKey);
  });

  it("takes line 33 column C as stated, $0 included, and never the months", () => {
    const zero = evaluate(facts(withAnnual({ ...annualWithoutAdvance, advancePayment: 0 })));
    expect(zero.line8962("11_col_f")).toBe(0);
    expect(zero.pendingFacts).not.toContain(coverageKey);
    const other = evaluate(facts(withAnnual({ ...annualWithoutAdvance, advancePayment: 5400 })));
    expect(other.line8962("11_col_f")).toBe(5400);
    expect(other.line8962("25_advance_payment_ptc")).toBe(5400);
    expect(other.pendingFacts).not.toContain(coverageKey);
  });

  it("does not ask for line 33 on the monthly calculation (lines 12-23)", () => {
    const months = MARKETPLACE_COVERAGE.months.map((row, index) =>
      index === 11 ? { ...row, enrollmentPremium: 700 } : row,
    );
    const coverage = { ...MARKETPLACE_COVERAGE, months, annualTotals: {} };
    const { line8962, pendingFacts } = evaluate(facts(coverage));
    expect(line8962("10_use_annual_calc_no")).toBe(true);
    expect(line8962("23_col_f")).toBe(500);
    expect(line8962("25_advance_payment_ptc")).toBe(6000);
    expect(pendingFacts).not.toContain(coverageKey);
  });
});
