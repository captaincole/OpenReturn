/*
 * Form 8962 lines 2b and 3 with dependents: Worksheet 1-2
 * (irs-8962-inst-2025::sec::line-2b::b01, ::line-3::b01). The returns start
 * from vayelle: joint filers with $68,000 of wages, two dependents and
 * $13,656 of advance payments.
 */

import { describe, expect, it } from "vitest";
import {
  PREMIUM_TAX_CREDIT_KEYS,
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  type ChildInvestmentIncomeFactValue,
} from "../../../../src/facts/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { vayelleScenario as base } from "../../../scenarios/synthetic/vayelle/index.js";

const ANSWER = PREMIUM_TAX_CREDIT_KEYS.dependentsModifiedAgi;
const CHILD = "orrin-ostermeck";

interface Changes {
  /* The stated answer; undefined leaves it unanswered. */
  answer: number | undefined;
  /* The son's interest and dividends, reported on Form 8814. */
  onForm8814?: ChildInvestmentIncomeFactValue;
  /* Changes to each dependent's fact; null removes both dependents. */
  dependents?: Record<string, unknown> | null;
}

function evaluate({ answer, onForm8814, dependents = {} }: Changes) {
  const isDependent = (key: string) => key.startsWith(makeDependentFactKey(""));
  const template = base.facts[0]!;
  const facts = base.facts
    .filter(({ key }) => key !== ANSWER && !(dependents === null && isDependent(key)))
    .map((fact) =>
      isDependent(fact.key)
        ? { ...fact, value: { ...(fact.value as object), ...dependents } }
        : fact,
    );
  const add = (category: string, key: string, value: unknown) =>
    facts.push({ ...template, id: `f-${key}`, category, key, value });
  if (answer !== undefined) add("health_coverage", ANSWER, answer);
  if (onForm8814) add("dependents", makeChildInvestmentIncomeFactKey(CHILD), onForm8814);
  const election = decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: "decisions.scope.must_file_8814",
    decision: true,
    rationale: "test",
  });
  const result = evaluateScenario({
    filing: { id: "form-8962-dependents", taxYear: base.taxYear },
    facts,
    decisions: onForm8814 ? [...base.decisions, election] : base.decisions,
  });
  const field = (formId: string, name: string) =>
    result.forms.get(formId)?.fields.find(({ fieldId }) => fieldId === `${formId}.${name}`)?.result;
  const value = (formId: string, name: string) => {
    const found = field(formId, name);
    return found?.ok ? found.value : undefined;
  };
  return {
    line: (name: string) => value("form-8962", `0.line.${name}`),
    /* A line with no value: "waits" for an answer, or "gap" (its own, or a line it reads). */
    blank: (name: string) => {
      const found = field("form-8962", `0.line.${name}`);
      if (found === undefined || found.ok) return undefined;
      return found.unsupported === true || found.behindGap !== undefined ? "gap" : "waits";
    },
    line17: value("form-1040", "line.17"),
    missing: result.forms.get("form-8962")?.missingInputs ?? [],
  };
}

const INTEREST: ChildInvestmentIncomeFactValue = {
  taxableInterest: 2000,
  estimatedTaxPaid: false,
  hadOtherIncome: false,
};

describe("the stated modified AGI of the dependents who must file", () => {
  it("adds to household income: $68,000 and $17,240", () => {
    const { line, missing } = evaluate({ answer: 17_240 });
    expect(line("2b_dependents_modified_agi")).toBe(17_240);
    expect(line("3_household_income")).toBe(85_240);
    expect(missing).toEqual([]);
  });

  it("0, no dependent must file: line 2b is blank and line 3 is line 2a", () => {
    const { line, line17, missing } = evaluate({ answer: 0 });
    expect(line("1_tax_family_size")).toBe(4);
    expect(line("2b_dependents_modified_agi")).toBeUndefined();
    expect(line("3_household_income")).toBe(68_000);
    // 217% of $31,200: 68,000 × 0.0268 = 1,822; 15,480 − 1,822 = 13,658 of credit.
    expect(line("5_household_income_percent_fpl")).toBe(217);
    expect(line("24_total_ptc")).toBe(13_658);
    expect(line("26_net_ptc")).toBe(2);
    expect(line17).toBeUndefined();
    expect(missing).toEqual([]);
  });

  it("unanswered: the answer is asked, and lines 2b, 3 and 29 and Form 1040 line 17 wait with no gap", () => {
    const { line, blank, line17, missing } = evaluate({ answer: undefined });
    expect(missing).toEqual([ANSWER]);
    expect(line("2a_modified_agi")).toBe(68_000);
    for (const name of [
      "2b_dependents_modified_agi",
      "3_household_income",
      "29_excess_advance_ptc_repayment",
    ]) {
      expect(blank(name), name).toBe("waits");
    }
    expect(line17).toBeUndefined();
  });

  it("a loss lowers household income, and line 3 is never below 0", () => {
    expect(evaluate({ answer: -8000 }).line("3_household_income")).toBe(60_000);
    expect(evaluate({ answer: -80_000 }).line("3_household_income")).toBe(0);
  });

  it("is neither asked nor counted with no dependent, or only children released on Form 8332", () => {
    for (const dependents of [null, { releasedToNoncustodialParent: true }]) {
      const unanswered = evaluate({ answer: undefined, dependents });
      expect(unanswered.line("1_tax_family_size")).toBe(2);
      expect(unanswered.line("3_household_income")).toBe(68_000);
      expect(unanswered.missing).not.toContain(ANSWER);
      expect(evaluate({ answer: 17_240, dependents }).line("3_household_income")).toBe(68_000);
    }
  });
});

describe("a child on Form 8814 (decision 8962-2)", () => {
  it("adds line 1b and the lesser of line 4 or $2,700, so line 3 holds all the child's income", () => {
    const small = evaluate({
      answer: 0,
      onForm8814: { ...INTEREST, taxExemptInterest: 90 },
    });
    expect(small.line("2a_modified_agi")).toBe(68_000);
    expect(small.line("2b_dependents_modified_agi")).toBe(2090);
    expect(small.line("3_household_income")).toBe(70_090);

    // $3,000 of interest: $300 is on the parents' return (Form 8814 line 12), $2,700 on line 2b.
    const large = evaluate({ answer: 0, onForm8814: { ...INTEREST, taxableInterest: 3000 } });
    expect(large.line("2a_modified_agi")).toBe(68_300);
    expect(large.line("2b_dependents_modified_agi")).toBe(2700);
    expect(large.line("3_household_income")).toBe(71_000);
  });

  it("adds to the dependents who must file", () => {
    const { line } = evaluate({ answer: 17_240, onForm8814: INTEREST });
    expect(line("2b_dependents_modified_agi")).toBe(19_240);
  });

  it("waits with the child's Form 8814, and is a gap with it", () => {
    const waits = evaluate({ answer: 0, onForm8814: { taxableInterest: 2000 } });
    expect(waits.blank("2b_dependents_modified_agi")).toBe("waits");
    expect(waits.blank("3_household_income")).toBe("waits");

    const gap = evaluate({
      answer: 0,
      onForm8814: { ...INTEREST, capitalGainDistributions: 500, collectiblesGain: 100 },
    });
    expect(gap.blank("2b_dependents_modified_agi")).toBe("gap");
    expect(gap.blank("3_household_income")).toBe("gap");
  });
});
