/*
 * Line 11 and Form 8815: "You must reduce your qualified expenses by the
 * following amounts. • Excludable U.S. series EE and I savings bond interest
 * from Form 8815" (irs-1040-inst-2025::sec::adjustments-to::b02); "A deduction
 * shall be allowed ... for expenses only to the extent the amount of such
 * expenses exceeds the amount excludable under section 135"
 * (usc-26-2025::sec::s62::d-2). Form 8815 line 9 takes the expenses before
 * that reduction: "do not reduce your educator expenses, if any, by the amount
 * on Form 8815, line 14" (irs-8815-form-2025::sec::step-action::b02).
 * The synthetic odessa scenario (a joint return with Form 8815) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  EDUCATOR_EXPENSE_KEYS,
  isSavingsBondCashedFactKey,
  makeSocialSecurityFactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { educatorExpensesAfterExclusion } from "../../../../src/federal/schedule-1/adjustments.js";
import { evaluateScenario } from "../../../../src/index.js";
import { socialSecurityTaxable } from "../../../../src/worksheets/socialSecurityBenefits.js";
import { odessaScenario as base } from "../../../scenarios/synthetic/odessa/index.js";

const template = base.facts.find((fact) => isSavingsBondCashedFactKey(fact.key)) as TaxFactRow;

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-1-educator-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value };
}

const LINE_9 = "0.line.9_modified_adjusted_gross_income";
const LINE_14 = "0.line.14_excludable_bond_interest";
const MAGI_WITHOUT_EDUCATOR = 168697;

describe("schedule-1-F1: the couple's expenses less the exclusion, then $300 each", () => {
  it.each([
    ["one educator, 300 paid, 200 excluded", { taxpayer: 300 }, 200, 100],
    ["one educator, 2,000 paid, 1,888 excluded", { taxpayer: 2000 }, 1888, 112],
    ["more excluded than paid", { taxpayer: 300 }, 500, 0],
    ["nothing excluded", { taxpayer: 450 }, 0, 300],
    [
      "both educators: the reduction comes off the couple's expenses",
      { taxpayer: 500, spouse: 300 },
      200,
      600,
    ],
    ["both educators, a larger exclusion", { taxpayer: 500, spouse: 300 }, 400, 400],
  ])("%s", (_, paid, excluded, deduction) => {
    expect(educatorExpensesAfterExclusion(paid, excluded)).toBe(deduction);
  });
});

describe("schedule-1-F1 on a return with Form 8815", () => {
  const educator = factRow("other", EDUCATOR_EXPENSE_KEYS.taxpayer, 2000);

  it("line 11 is the $2,000 paid less line 14, and line 9 takes the $300 before it", () => {
    const run = evaluate([...base.facts, educator]);
    const line14 = run.value("form-8815", LINE_14) as number;
    expect(line14).toBeGreaterThan(0);
    expect(run.value("form-8815", LINE_9)).toBe(MAGI_WITHOUT_EDUCATOR - 300);
    expect(run.value("schedule-1", "1.line.11")).toBe(Math.min(300, 2000 - line14));
  });

  it("with Social Security benefits, line 6b takes line 11 before the exclusion (26 U.S.C. 86(b)(2)), and line 11 subtracts line 14", () => {
    const benefits = factRow("retirement", makeSocialSecurityFactKey("ssa"), {
      payerName: "SSA",
      box5: 6000,
    });
    const run = evaluate([...base.facts, educator, benefits]);
    const expected = socialSecurityTaxable({
      benefits: 6000,
      otherIncome: 154700 + 14042,
      taxExemptInterest: 0,
      adjustments: 45 + 300,
      filingStatus: "married_filing_jointly",
    }).taxable;
    expect(run.value("form-1040", "line.6b")).toBe(expected);
    const line14 = run.value("form-8815", LINE_14) as number;
    expect(line14).toBeGreaterThan(0);
    expect(run.value("schedule-1", "1.line.11")).toBe(Math.min(300, 2000 - line14));
  });

  it("with Social Security benefits and no Form 8815, line 11 is the stated amount, at most $300: no loop", () => {
    const benefits = factRow("retirement", makeSocialSecurityFactKey("ssa"), {
      payerName: "SSA",
      box5: 18000,
    });
    const noBonds = base.facts.filter((fact) => !isSavingsBondCashedFactKey(fact.key));
    const run = evaluate([...noBonds, educator, benefits]);
    expect(run.value("schedule-1", "1.line.11")).toBe(300);
  });

  it("without Form 8815 line 11 is the stated amount, at most $300", () => {
    const noBonds = base.facts.filter((fact) => !isSavingsBondCashedFactKey(fact.key));
    const run = evaluate([...noBonds, educator]);
    expect(run.value("schedule-1", "1.line.11")).toBe(300);
  });
});
