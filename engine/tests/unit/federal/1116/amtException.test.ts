/*
 * The adjustment exception and the AMT (law audit 1116-F5). "If you are
 * subject to the AMT, see the special rules in Regulations section
 * 1.904(b)-1(b)(3)" (irs-1116-inst-2025::sec::qualified-dividends-and-capital-gain-tax::b02):
 * a taxpayer "subject to alternative minimum tax under section 55 ... may make
 * such election if the rate of tax imposed on such taxpayer's alternative
 * minimum taxable income (excluding net capital gain and any qualified
 * dividend income) under section 55 does not exceed 26 percent"
 * (cfr-26-2025::sec::s1.904(b)-1::b-3-p2), that is, Form 6251 line 17 at most
 * $239,100 ($119,550 married filing separately).
 *
 * The base is the synthetic faile with $20,000 of fund dividends, $5,000 of
 * them foreign qualified dividends with $750 of tax, wages that bring taxable
 * income near $150,000, and a stated incentive stock option spread.
 */

import { describe, expect, it } from "vitest";
import {
  AMT_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeDividendFactKey,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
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

function factsWith(spread: number): TaxFactRow[] {
  const changed = base.facts.map((fact) => {
    const value = fact.value as Record<string, unknown>;
    if (fact.key === W2) return { ...fact, value: { ...value, box1: 145750 } };
    if (fact.key === FUND)
      return { ...fact, value: { ...value, box1a: 20000, box1b: 20000, box7: 750 } };
    return fact;
  });
  return [
    ...changed,
    row("investment_income", makeForeignIncomeStatementKey(FUND), {
      grossIncome: 5000,
      qualifiedDividends: 5000,
    }),
    row("investment_income", makeForeignIncomeStatementKey(BONDS), {
      grossIncome: 780,
      country: "Canada",
    }),
    row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0),
    row("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false),
    row("foreign", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false),
    row("other", AMT_KEYS.isoExerciseSpread, spread),
  ];
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1116-amt-exception", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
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

describe("the adjustment exception for a filer subject to the AMT", () => {
  it("no spread, no AMT: the exception applies, line 1a takes the $5,000 as it is", () => {
    const run = evaluate(factsWith(0));
    expect(run.value("form-6251", "form-6251.0.line.11_amt")).toBeUndefined();
    expect(run.value("form-1116", RIC_LINE_1A)).toBe(5000);
    expect(run.value("form-1116", LINE_18)).toBe(run.value("form-1040", "form-1040.line.15"));
  });

  it("a $400,000 spread: AMT at 28%, so the dividends are adjusted (0.4054) and line 18 is the worksheet's", () => {
    const run = evaluate(factsWith(400000));
    expect(run.value("form-6251", "form-6251.0.line.11_amt") as number).toBeGreaterThan(0);
    expect(
      run.value("form-6251", "form-6251.1.line.17_line_12_minus_16") as number,
    ).toBeGreaterThan(239100);
    expect(run.value("form-1116", RIC_LINE_1A)).toBe(2027);
    const taxable = run.value("form-1040", "form-1040.line.15") as number;
    // Worksheet for Line 18: taxable income less 0.5946 of the $20,000 taxed at 15%.
    expect(run.value("form-1116", LINE_18)).toBe(taxable - 11892);
  });

  it("a $60,000 spread: subject to the AMT, but line 17 is under $239,100 (26%): the exception stays", () => {
    const run = evaluate(factsWith(60000));
    expect(run.value("form-6251", "form-6251.1.line.17_line_12_minus_16") as number).toBeLessThan(
      239100,
    );
    expect(run.value("form-1116", RIC_LINE_1A)).toBe(5000);
  });
});
