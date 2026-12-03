/*
 * Form 8801 law audit findings 8801-F1 and F4. The synthetic logain
 * scenario is the base: a 2024 AMT with a $280 AMT foreign tax credit on 2024
 * Form 6251 line 8, claimed by the election without Form 1116.
 */

import { describe, expect, it } from "vitest";
import {
  PRIOR_YEAR_MINIMUM_TAX_KEYS as KEYS,
  type PriorYearForm6251,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { lines1To10 } from "../../../../src/federal/8801/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { logainScenario as base } from "../../../scenarios/synthetic/logain/index.js";

const PRIOR_KEYS = new Set<string>(Object.values(KEYS));
const isPriorYear = (fact: TaxFactRow) => PRIOR_KEYS.has(fact.key);
const otherFacts = base.facts.filter((fact) => !isPriorYear(fact));
const priorFacts = base.facts.filter(isPriorYear);
const baseForm6251 = priorFacts.find((fact) => fact.key === KEYS.form6251)!
  .value as PriorYearForm6251;

function evaluate(changes: Record<string, unknown>) {
  const prior = priorFacts
    .filter((fact) => !(fact.key in changes))
    .concat(
      Object.entries(changes)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => ({ ...priorFacts[0]!, id: `f-${key}`, key, value })),
    );
  const result = evaluateScenario({
    filing: { id: "form-8801-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...prior],
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-8801")?.fields.find((each) => each.fieldId === `form-8801.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) => {
    const found = field(id);
    return found !== undefined && !found.ok && found.unsupported === true;
  };
  return { value, isGap, missing: result.forms.get("form-8801")?.missingInputs ?? [] };
}

const LINE12 = "0.line.12_minimum_tax_foreign_tax_credit";
const LINE13 = "0.line.13_tentative_minimum_tax_exclusion_items";
const LINE10 = "0.line.10_amount_after_exemption";

/*
 * irs-8801-inst-2025::sec::line-12::b01: with the election, "your MTFTCE is the
 * same as the foreign tax credit on your 2024 Schedule 3 (Form 1040), line 1";
 * otherwise it is the AMTFTC refigured with only exclusion items. Neither
 * depends on 2024 Form 6251 line 8, which is blank when no 2024 AMT was owed
 * (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01).
 */
describe("8801-F1: line 12 does not depend on 2024 Form 6251 line 8", () => {
  const blankLine8 = { [KEYS.form6251]: { ...baseForm6251, line8: undefined } };

  it("the election with line 8 blank: line 12 is the 2024 Schedule 3 line 1 amount", () => {
    const run = evaluate(blankLine8);
    expect(run.value(LINE12)).toBe(280);
    expect(run.value(LINE13)).toBe((run.value("0.line.11_tax_on_line_10") as number) - 280);
  });

  it("Form 1116 with line 8 blank: line 12 is a gap, not $0", () => {
    const run = evaluate({ ...blankLine8, [KEYS.foreignTaxCredit]: { method: "form_1116" } });
    expect(run.isGap(LINE12)).toBe(true);
  });

  it("asks how the 2024 credit was claimed while line 10 is above 0, also with line 8 blank", () => {
    const run = evaluate({ ...blankLine8, [KEYS.foreignTaxCredit]: undefined });
    expect(run.missing).toContain(KEYS.foreignTaxCredit);
    expect(run.value(LINE12)).toBeUndefined();
  });

  it("no 2024 foreign tax credit: line 12 blank, line 13 is line 11", () => {
    const run = evaluate({ ...blankLine8, [KEYS.foreignTaxCredit]: { method: "none" } });
    expect(run.missing).toEqual([]);
    expect(run.value(LINE12)).toBeUndefined();
    expect(run.value(LINE13)).toBe(run.value("0.line.11_tax_on_line_10"));
  });
});

/*
 * irs-8801-inst-2025::sec::line-10::b01: "If you filed Form 1040-NR for 2024
 * and had a net gain on the disposition of U.S. real property interests, line
 * 10 can't be less than the smaller of that net gain or line 4."
 */
describe("8801-F4: line 10 with a 2024 Form 1040-NR net gain on U.S. real property", () => {
  it("lines1To10 keeps line 10 at least the smaller of the gain or line 4", () => {
    const without = lines1To10("single", 100_000, 0, undefined);
    expect(without.line10).toBeLessThan(100_000);
    expect(lines1To10("single", 100_000, 0, undefined, 100_000).line10).toBe(100_000);
    expect(lines1To10("single", 100_000, 0, undefined, 40_000).line10).toBe(40_000);
  });

  it("the answer raises line 10 on the return", () => {
    // Line 4 is about 685,000 and line 10 618,213: a $650,000 gain is the floor.
    const run = evaluate({ [KEYS.form1040NrRealPropertyGain]: 650_000 });
    expect(run.value("0.line.4_combine_lines_1_2_3")).toBeGreaterThan(650_000);
    expect(run.value(LINE10)).toBe(650_000);
    expect(evaluate({}).value(LINE10)).toBe(618_213);
  });
});
