/*
 * Form 8582-CR with a Schedule K-1 rental real estate credit: a real estate
 * professional who materially participated has no passive credit
 * (irs-8582cr-inst-2025::sec::activities-that-aren-t-passive::b01, item 2),
 * and a low-income housing credit through an interest acquired before 1990
 * goes on Worksheet 2, Part III (reporting-credits-from-the-activities::b02).
 * The synthetic arram scenario, without its stated credits and its rental
 * (whose loss with a K-1 makes Form 8582's modified AGI a gap), is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type K1HoldingFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { arramScenario as base } from "../../../scenarios/synthetic/arram/index.js";

const ENTITY = "riverbend-housing";
const K1_KEY = makePartnershipK1FactKey(ENTITY);
const HOLDING_KEY = makeK1HoldingFactKey(ENTITY);

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* A partnership K-1 with one box 15 credit (code D: low-income housing, other), and the holding. */
function k1Facts(holding: K1HoldingFactValue | undefined, code = "D", amount = 15_000) {
  const k1 = row("k1", K1_KEY, {
    form: "1065",
    entityName: "Riverbend Housing Partners LP",
    entityEin: "00-0085820",
    partnerType: "limited",
    boxes: [{ box: "15", code, amount }],
  });
  return holding === undefined ? [k1] : [k1, row("k1", HOLDING_KEY, holding)];
}

const withoutCredits = base.facts.filter(
  (fact) => !fact.key.startsWith("general_business_credit.") && fact.category !== "rental",
);

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8582-cr-k1-test", taxYear: base.taxYear },
    facts: [...withoutCredits, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, value, missing };
}

const holding = (answers: Partial<K1HoldingFactValue>): K1HoldingFactValue => ({
  owner: "taxpayer",
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 50_000,
  ...answers,
});

describe("a K-1 rental real estate credit of a real estate professional (8582-cr-F1)", () => {
  it("is nonpassive: no Form 8582-CR, and Form 3800 allows the credit in column (e)", () => {
    const run = evaluate(k1Facts(holding({ realEstateProfessional: true })));
    expect(run.files("form-8582-cr")).toBe(false);
    expect(run.value("form-3800", "3.part3.4d_form_8586_col_e")).toBe(15_000);
    expect(run.value("form-3800", "3.part3.4d_form_8586_col_d")).toBeUndefined();
  });

  it("not a real estate professional: passive, through Form 8582-CR", () => {
    const run = evaluate(
      k1Facts(holding({ realEstateProfessional: false, interestAcquiredBefore1990: false })),
    );
    expect(run.files("form-8582-cr")).toBe(true);
    expect(run.value("form-8582-cr", "0.line.3a_low_income_post_1989_credits")).toBe(15_000);
  });

  it("the answer is asked when the holding does not give it", () => {
    const run = evaluate(k1Facts(holding({})));
    expect(run.missing("form-3800")).toContain(HOLDING_KEY);
  });
});

describe("a K-1 low-income housing credit through an interest acquired before 1990 (8582-cr-F2)", () => {
  it("goes on Worksheet 2: line 2a, Part III", () => {
    const run = evaluate(
      k1Facts(holding({ realEstateProfessional: false, interestAcquiredBefore1990: true })),
    );
    expect(run.value("form-8582-cr", "0.line.2a_rehab_pre_1990_credits")).toBe(15_000);
    expect(run.value("form-8582-cr", "0.line.3a_low_income_post_1989_credits")).toBeUndefined();
  });

  it("the answer is asked for a passive low-income housing credit", () => {
    const run = evaluate(k1Facts(holding({ realEstateProfessional: false })));
    expect(run.missing("form-3800")).toContain(HOLDING_KEY);
    expect(run.value("form-8582-cr", "0.line.3a_low_income_post_1989_credits")).toBeUndefined();
  });
});
