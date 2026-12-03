/*
 * Schedule 3 line 1 by the election to claim the foreign tax credit without
 * Form 1116 (law audit schedule-3-F1, F4, F5, F6). The engine follows the
 * Form 1116 instructions' conditions (1116/QUESTIONS.md item 16), and with
 * them "You are still required to take into account the general rules for
 * determining whether a tax is creditable" and "to reduce the taxes available
 * for credit by any amount you would have entered on line 12 of Form 1116"
 * (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03).
 * The base is the synthetic faile: $118.40 of fund tax on a 1099-DIV and $31.20
 * of Canadian tax on a 1099-INT, $150 by the election.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  PUERTO_RICO_RESIDENCE_KEY,
  makeAmericanSamoaExclusionFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeTaxNotCreditableKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { beryllaScenario } from "../../../scenarios/synthetic/berylla/index.js";
import { FUND_SLUG } from "../../../scenarios/synthetic/faile/facts.js";
import { faileScenario as base } from "../../../scenarios/synthetic/faile/index.js";
import { harnanScenario } from "../../../scenarios/synthetic/harnan/index.js";

const FUND = makeDividendFactKey(FUND_SLUG);
const BONDS = makeInterestFactKey("lone-star");
const GATE = FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable;
const AMERICAN_SAMOA_KEY = makeAmericanSamoaExclusionFactKey("taxpayer");

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* A fact of another scenario, moved onto this return. */
const borrowed = (facts: readonly TaxFactRow[], key: string): TaxFactRow => ({
  ...facts.find((fact) => fact.key === key)!,
  userId: base.facts[0]!.userId,
  taxYear: base.taxYear,
});

/* The base facts without the answer, each fact for a key replaced (undefined drops it), extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => fact.key !== GATE)
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const valueOf = (key: string) =>
  base.facts.find((fact) => fact.key === key)!.value as Record<string, unknown>;

const answered = (yes: boolean) => row("foreign", GATE, yes);

const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-3-election-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const line1 = result.forms
    .get("schedule-3")
    ?.fields.find((each) => each.fieldId === "schedule-3.0.line.1")?.result;
  return {
    files,
    line1: line1?.ok ? line1.value : isGap(line1) ? line1 : undefined,
    missing: (formId: string) => result.forms.get(formId)?.missingInputs ?? [],
  };
}

describe("creditable: the common case, one answer (schedule-3-F5, F6)", () => {
  it("asks whether any tax is not creditable, and line 1 waits for the answer", () => {
    const run = evaluate(factsWith({}));
    expect(run.files("schedule-3")).toBe(true);
    expect(run.missing("schedule-3")).toContain(GATE);
    expect(run.line1).toBeUndefined();
  });

  it("no: all of it is creditable, $150 by the election", () => {
    const run = evaluate(factsWith({}, [answered(false)]));
    expect(run.files("form-1116")).toBe(false);
    expect(run.missing("schedule-3")).toEqual([]);
    expect(run.line1).toBe(150);
  });

  it("yes: each statement's part that is not creditable is asked", () => {
    const run = evaluate(factsWith({}, [answered(true)]));
    expect(run.missing("schedule-3")).toEqual([
      makeTaxNotCreditableKey(FUND),
      makeTaxNotCreditableKey(BONDS),
    ]);
    expect(run.line1).toBeUndefined();
  });

  it("a fund held 10 days around the ex-dividend date: its $118.40 is not creditable, line 1 $31", () => {
    const facts = factsWith({}, [
      answered(true),
      row("foreign", makeTaxNotCreditableKey(FUND), 118.4),
      row("foreign", makeTaxNotCreditableKey(BONDS), 0),
    ]);
    expect(evaluate(facts).line1).toBe(31);
  });

  it("a treaty rate: $300 withheld, $150 refundable, $150 creditable within the $300 limit", () => {
    // Reported $300 + $31.20 = $331.20 is over the limit; the creditable $181.20 is not.
    const facts = factsWith({ [FUND]: { ...valueOf(FUND), box7: 300 } }, [
      answered(true),
      row("foreign", makeTaxNotCreditableKey(FUND), 150),
      row("foreign", makeTaxNotCreditableKey(BONDS), 0),
    ]);
    const run = evaluate(facts);
    expect(run.files("form-1116")).toBe(false);
    expect(run.line1).toBe(181);
  });
});

describe("a section 901(j) country (schedule-3-F4)", () => {
  it("Iran on the 1099-INT: separate category income, so no election and no $31.20 credit", () => {
    const facts = factsWith({ [BONDS]: { ...valueOf(BONDS), box7: "Iran" } }, [answered(false)]);
    const run = evaluate(facts);
    expect(run.files("form-1116")).toBe(true);
    expect(isGap(run.line1)).toBe(true);
  });
});

describe("excluded territory income (schedule-3-F1)", () => {
  const puertoRico = borrowed(harnanScenario.facts, PUERTO_RICO_RESIDENCE_KEY);
  const americanSamoa = borrowed(beryllaScenario.facts, AMERICAN_SAMOA_KEY);

  it("a Puerto Rico resident: the tax paid to Puerto Rico comes off, line 1 $118", () => {
    const facts = factsWith({ [BONDS]: { ...valueOf(BONDS), box7: "Puerto Rico" } }, [
      answered(false),
      puertoRico,
    ]);
    expect(evaluate(facts).line1).toBe(118);
  });

  it("a Form 4563 filer: the tax paid to American Samoa comes off, line 1 $118", () => {
    const facts = factsWith({ [BONDS]: { ...valueOf(BONDS), box7: "American Samoa" } }, [
      answered(false),
      americanSamoa,
    ]);
    const run = evaluate(facts);
    expect(run.files("form-4563")).toBe(true);
    expect(run.line1).toBe(118);
  });

  it("a Puerto Rico resident keeps the credit for tax paid to Canada", () => {
    expect(evaluate(factsWith({}, [answered(false), puertoRico])).line1).toBe(150);
  });

  it("with Form 1116, Puerto Rico income makes line 12 a gap", () => {
    const decisions = [
      ...base.decisions,
      decisionRow({
        userId: base.facts[0]!.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_1116",
        decision: true,
        rationale: "test",
      }),
    ];
    const statements = [FUND, BONDS].map((key) =>
      row("investment_income", `${key}.foreign_income`, { grossIncome: 1000 }),
    );
    const run = evaluate(factsWith({}, [answered(false), puertoRico, ...statements]), decisions);
    expect(run.files("form-1116")).toBe(true);
    expect(isGap(run.line1)).toBe(true);
  });
});
