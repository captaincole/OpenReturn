/*
 * Decision `decisions.foreign_tax_credit.elect_adjustment_exception`:
 * "If you qualify for the adjustment exception, you can elect not to adjust
 * your qualified dividends and capital gains"
 * (irs-1116-inst-2025::sec::individuals-who-completed-a-qualified-dividends::b01).
 * Absent or true takes the exception; false opts out and completes the
 * Worksheet for Line 18 (and rate adjustments on foreign preferential income).
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeDividendFactKey,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { ADJUSTMENT_EXCEPTION_DECISION_KEY } from "../../../../src/federal/1116/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { FUND_SLUG } from "../../../scenarios/synthetic/faile/facts.js";
import { faileScenario as base } from "../../../scenarios/synthetic/faile/index.js";

const FUND = makeDividendFactKey(FUND_SLUG);
const BONDS = makeInterestFactKey("lone-star");
const W2 = makeW2FactKey("bluebonnet");

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function factsWith(foreignQualifiedDividends: number): TaxFactRow[] {
  const changed = base.facts.map((fact) => {
    const value = fact.value as Record<string, unknown>;
    if (fact.key === W2) return { ...fact, value: { ...value, box1: 145750 } };
    if (fact.key === FUND)
      return { ...fact, value: { ...value, box1a: 20000, box1b: 20000, box7: 1500 } };
    return fact;
  });
  return [
    ...changed,
    row("investment_income", makeForeignIncomeStatementKey(FUND), {
      grossIncome: 5000,
      qualifiedDividends: foreignQualifiedDividends,
    }),
    row("investment_income", makeForeignIncomeStatementKey(BONDS), {
      grossIncome: 780,
      country: "Canada",
    }),
    row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0),
    row("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false),
    row("foreign", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false),
  ];
}

function decisionsWith(elect?: boolean): AIDecisionRow[] {
  if (elect === undefined) return base.decisions;
  return [
    ...base.decisions,
    {
      ...base.decisions[0]!,
      id: "d-1116-adj-exception",
      decisionKey: ADJUSTMENT_EXCEPTION_DECISION_KEY,
      decision: elect,
    },
  ];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1116-adjustment-choice", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value };
}

const RIC_LINE_1A = "form-1116.0.line.1a_gross_foreign_income_col_a";
const LINE_18 = "form-1116.1.line.18_taxable_income_all_sources";
const LINE_21 = "form-1116.1.line.21_maximum_amount_of_credit";

describe("Form 1116 adjustment exception decision", () => {
  it("defaults to taking the adjustment exception when the decision is absent or true", () => {
    const facts = factsWith(5000);
    const absent = evaluate(facts, decisionsWith(undefined));
    const explicitTrue = evaluate(facts, decisionsWith(true));
    const taxable = absent.value("form-1040", "form-1040.line.15") as number;
    expect(absent.value("form-1116", RIC_LINE_1A)).toBe(5000);
    expect(absent.value("form-1116", LINE_18)).toBe(taxable);
    expect(explicitTrue.value("form-1116", RIC_LINE_1A)).toBe(5000);
    expect(explicitTrue.value("form-1116", LINE_18)).toBe(taxable);
  });

  it("opts out when false: rate-adjusts foreign qualified dividends and completes the Worksheet for Line 18", () => {
    const run = evaluate(factsWith(5000), decisionsWith(false));
    const taxable = run.value("form-1040", "form-1040.line.15") as number;
    // 5,000 × 0.4054 = 2,027; Worksheet for Line 18 subtracts 0.5946 × 20,000 = 11,892.
    expect(run.value("form-1116", RIC_LINE_1A)).toBe(2027);
    expect(run.value("form-1116", LINE_18)).toBe(taxable - 11892);
  });

  it("opting out with zero foreign qualified dividends lowers line 18 and raises the line 21 limit", () => {
    const facts = factsWith(0);
    const withException = evaluate(facts, decisionsWith(true));
    const optedOut = evaluate(facts, decisionsWith(false));
    const taxable = withException.value("form-1040", "form-1040.line.15") as number;
    expect(optedOut.value("form-1116", RIC_LINE_1A)).toBe(5000);
    expect(optedOut.value("form-1116", LINE_18)).toBe(taxable - 11892);
    expect(optedOut.value("form-1116", LINE_21) as number).toBeGreaterThan(
      withException.value("form-1116", LINE_21) as number,
    );
  });
});
