/*
 * Form 8815 line 9 reads lines of Schedule B, Form 1040 and Schedule 1
 * (irs-8815-form-2025::sec::step-action::b03). A line it reads that is a gap
 * or that waits for an answer is never read as 0 (8815-F3, 8815-F4).
 */

import { describe, expect, it } from "vitest";
import {
  ADOPTION_KEYS,
  EDUCATOR_EXPENSE_KEYS,
  EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS,
  isSavingsBondCashedFactKey,
  isSavingsBondExpenseFactKey,
  makeAdoptionChildFactKey,
  makeRetirementDistributionFactKey,
  makeSocialSecurityFactKey,
  PUERTO_RICO_RESIDENCE_KEY,
  type RetirementDistributionFactValue,
  type SelfEmployedHealthPlanFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ispanScenario } from "../../../scenarios/synthetic/ispan/index.js";
import { odessaScenario as base } from "../../../scenarios/synthetic/odessa/index.js";

const template = base.facts.find((fact) => isSavingsBondExpenseFactKey(fact.key))!;
const bondFacts = base.facts.filter(
  (fact) => isSavingsBondCashedFactKey(fact.key) || isSavingsBondExpenseFactKey(fact.key),
);

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const decision = (userId: string, key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId, taxYear: base.taxYear, key, decision: value, rationale: "test" });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8815-line9-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value, result };
}

const LINE_9 = "0.line.9_modified_adjusted_gross_income";
const LINE_14 = "0.line.14_excludable_bond_interest";
const SCHEDULE_B_LINE_4 = "0.line.4_taxable_interest";

describe("8815-F4: a line 9 part that is a gap", () => {
  it("Form 1040 line 6b a gap (the lump-sum election): line 9 and Schedule B line 4 are not figured", () => {
    const benefits = factRow("retirement", makeSocialSecurityFactKey("ssa"), {
      payerName: "SSA",
      box5: 18000,
    });
    const election = factRow("other", "federal_return.social_security_lump_sum_election", true);
    const run = evaluate([...base.facts, benefits, election]);
    expect(run.field("form-1040", "line.6b")).toMatchObject({ unsupported: true });
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
    expect(run.value("form-8815", LINE_14)).toBeUndefined();
    expect(run.value("schedule-b", SCHEDULE_B_LINE_4)).toBeUndefined();
  });
});

describe("8815-F4: a line 9 part that waits", () => {
  it("Form 1040 line 4b waits for the Roth IRA answers: line 9 waits, not 0 for line 4b", () => {
    const roth: RetirementDistributionFactValue = {
      payerName: "Black Mountain Brokerage",
      owner: "taxpayer",
      box1: 4000,
      box2b: { taxableAmountNotDetermined: true },
      box7: "T",
      box7IraSepSimple: false,
    };
    const row = factRow(
      "retirement",
      makeRetirementDistributionFactKey("black-mountain", "roth"),
      roth,
    );
    const run = evaluate([...base.facts, row]);
    expect(run.value("form-1040", "line.4a")).toBe(4000);
    expect(run.value("form-1040", "line.4b")).toBeUndefined();
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
    expect(run.value("schedule-b", SCHEDULE_B_LINE_4)).toBeUndefined();
  });
});

describe("8815-F3: self-employed health insurance with the premium tax credit", () => {
  it("Schedule 1 line 17 is a gap (Pub. 974): line 9 and Schedule B line 4 are not figured", () => {
    const isPlan = (fact: TaxFactRow) => fact.key.startsWith("se_health_plan.");
    const planFact = ispanScenario.facts.find(isPlan)!;
    const marketplace = {
      ...planFact,
      value: { ...(planFact.value as SelfEmployedHealthPlanFactValue), throughMarketplace: true },
    };
    const facts = [
      ...ispanScenario.facts.filter((fact) => !isPlan(fact)),
      marketplace,
      ...bondFacts.map((fact) => ({ ...fact, userId: planFact.userId })),
    ];
    const decisions = [
      ...ispanScenario.decisions,
      decision(planFact.userId, "decisions.scope.must_file_8962", true),
    ];
    const run = evaluate(facts, decisions);
    expect(run.field("schedule-1", "1.line.17")).toMatchObject({ unsupported: true });
    expect(run.value("form-8815", "0.line.8_interest_times_ratio")).toBeGreaterThan(0);
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
    expect(run.value("schedule-b", SCHEDULE_B_LINE_4)).toBeUndefined();
  });
});

describe("8815-F7: Schedule B line 4 while Form 8815 line 14 is blank", () => {
  it("no filing status yet: line 14 waits, and Schedule B line 4 waits with it, not line 2 in full", () => {
    const noStatus = base.decisions.filter(
      (each) => each.decisionKey !== "decisions.scope.filing_status",
    );
    const run = evaluate(base.facts, noStatus);
    expect(run.value("form-8815", "0.line.8_interest_times_ratio")).toBeGreaterThan(0);
    expect(run.value("form-8815", LINE_14)).toBeUndefined();
    expect(run.value("schedule-b", "0.line.3_excludable_savings_bond_interest")).toBeUndefined();
    expect(run.value("schedule-b", SCHEDULE_B_LINE_4)).toBeUndefined();
  });
});

describe("8815-F2: educator expenses on line 9 before this exclusion", () => {
  /* Odessa's Schedule 1 line 11 is 0: her $300 of classroom supplies, less this exclusion. */
  const stated = factRow("other", EDUCATOR_EXPENSE_KEYS.taxpayer, 0);
  const before = factRow("other", EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS.taxpayer, 300);

  it("line 9 subtracts the $300 not reduced by line 14 (step-action::b02)", () => {
    const run = evaluate([...base.facts, stated, before]);
    expect(run.value("schedule-1", "1.line.11")).toBe(0);
    // 168,697 − 300 = 168,397; without it, 168,697.
    expect(run.value("form-8815", LINE_9)).toBe(168397);
    expect(run.value("form-8815", "3.line.4_worksheet_schedule_1_adjustments")).toBe(345);
  });

  it("asks for the amount before the exclusion when an educator expense is stated, and waits", () => {
    const run = evaluate([...base.facts, stated]);
    expect(run.result.forms.get("form-8815")?.missingInputs).toContain(
      EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS.taxpayer,
    );
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
  });

  it("no educator expense: nothing is asked", () => {
    expect(evaluate(base.facts).result.forms.get("form-8815")?.missingInputs ?? []).toEqual([]);
  });
});

describe("8815-F5: excluded employer adoption benefits on line 9", () => {
  /* A special needs adoption final in 2025, an employer with a qualified program, no code T. */
  const child = factRow("dependents", makeAdoptionChildFactKey("kit"), {
    firstName: "Kit",
    lastName: "Odessa",
    birthYear: 2022,
    specialNeeds: true,
    finalYear: 2025,
  });
  const program = factRow("dependents", ADOPTION_KEYS.employerHasQualifiedProgram, true);
  const carryforward = factRow("dependents", ADOPTION_KEYS.creditCarryforward, 0);

  it("adds back Form 8839 line 30 (step-action::b03): 1z less line 1f plus line 23", () => {
    const run = evaluate([...base.facts, child, program, carryforward]);
    expect(run.value("form-8839", "1.line.30_total_excluded_benefits")).toBe(17280);
    expect(run.value("form-1040", "line.1f")).toBe(-17280);
    // Line 9 is the base 168,697: line 1z less line 1f (−17,280) plus line 23 (0), not 168,697 − 17,280.
    expect(run.value("form-8815", LINE_9)).toBe(168697);
    expect(run.value("form-8815", "3.line.2_worksheet_other_income_total")).toBe(154700);
  });

  it("waits with Form 8839 Part III while the employer-program answer is missing", () => {
    const run = evaluate([...base.facts, child, carryforward]);
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
  });
});

describe("8815-F6: income from Puerto Rico excluded by a bona fide resident", () => {
  const residence = (excludedIncome: number | undefined) =>
    factRow("foreign", PUERTO_RICO_RESIDENCE_KEY, {
      excludedIncome,
      excludedGrossIncome: excludedIncome,
      socialSecurityTaxWithheld: 0,
      medicareTaxWithheld: 0,
    });

  it("line 9 adds it (step-action::b03; usc-26-2025::sec::s135::c-4, section 933)", () => {
    const run = evaluate([...base.facts, residence(5000)]);
    // 168,697 + 5,000 = 173,697.
    expect(run.value("form-8815", LINE_9)).toBe(173697);
  });

  it("asks for the amount when the fact has none, and line 9 waits", () => {
    const run = evaluate([...base.facts, residence(undefined)]);
    expect(run.result.forms.get("form-8815")?.missingInputs).toContain(PUERTO_RICO_RESIDENCE_KEY);
    expect(run.value("form-8815", LINE_9)).toBeUndefined();
  });
});
