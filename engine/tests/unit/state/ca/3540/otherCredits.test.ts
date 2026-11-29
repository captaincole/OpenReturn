/*
 * FTB 3540's credits with the credits that read the tax they leave: Schedule S
 * line 2 (the other state tax credit), FTB 3801-CR's passive credits after
 * them in Schedule P (540) Section B2, and FTB 3804-CR's PTE elective tax
 * credit. The credit is a code 196 carryover (Section B2) added to the domon
 * and leonin scenarios, so each return's other numbers stay as their tests
 * state them (the FTB 3503 test of the same chain, 3503/otherCredits.test.ts).
 */

import { describe, expect, it } from "vitest";
import {
  CA_NATURAL_HERITAGE_KEYS,
  makeCaRepealedCreditCarryoverFactKey,
  makeOtherStateTaxFactKey,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { domonScenario as domon } from "../../../../scenarios/synthetic/domon/index.js";
import { leoninScenario as leonin } from "../../../../scenarios/synthetic/leonin/index.js";
import type { Scenario } from "../../../../types.js";

const row = (base: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

/* A 2024 carryover of the commercial solar electric system credit (code 196, Section B2). */
const solarCarryover = (base: Scenario, amount: number) =>
  row(base, "other", makeCaRepealedCreditCarryoverFactKey("196"), amount);

const heritageCarryover = (base: Scenario, amount: number) =>
  row(base, "other", CA_NATURAL_HERITAGE_KEYS.carryover, amount);

/* Tax paid to Massachusetts on $20,000 of wages that California taxes too. */
const massachusetts = (base: Scenario) =>
  row(base, "state_local_tax", makeOtherStateTaxFactKey("ma"), {
    state: "MA",
    items: [{ description: "Wages", californiaAmount: 20000, otherStateAmount: 20000 }],
    taxPaid: 1000,
    otherStateAdjustedGrossIncome: 20000,
  });

function evaluate(base: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3540-other-credits-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const sectionB2 = (line: number, column: string) =>
    value("schedule-p", `3.part3.${line}_${column}`);
  return { value, files, sectionB2 };
}

const SCHEDULE_S_LINE_2 = "0.line.2_california_tax_liability";

describe("FTB 3540 with Schedule S and FTB 3804-CR: domon", () => {
  it("Schedule S line 2 and FTB 3804-CR line 4 each take the credit out once", () => {
    const before = evaluate(domon, domon.facts);
    expect(before.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(19959);
    const run = evaluate(domon, [...domon.facts, solarCarryover(domon, 1000)]);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(19959);
    expect(run.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBe(1000);
    // Form 540 line 48 without the other state and PTE credits: 19,959 − 1,000.
    expect(run.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(18959);
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(1540);
    // Three credits attach Schedule P (540): code 196 on line 16, then lines 20 and 21.
    expect(run.files("schedule-p")).toBe(true);
    expect(run.sectionB2(16, "credit_code")).toBe("196");
    expect(run.sectionB2(16, "tax_balance_col_c")).toBe(18959);
    // The PTE credit takes what is left: 19,959 − 1,000 − 1,540.
    expect(run.value("form-3804-cr", "0.part2.4_credit_claimed_current_year")).toBe(17419);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });

  it("with FTB 3503's credit before it, Schedule S line 2 subtracts both once", () => {
    const run = evaluate(domon, [
      ...domon.facts,
      heritageCarryover(domon, 600),
      solarCarryover(domon, 400),
    ]);
    expect(run.sectionB2(16, "credit_code")).toBe("213");
    expect(run.sectionB2(17, "credit_code")).toBe("196");
    expect(run.sectionB2(17, "tax_balance_col_c")).toBe(18959);
    expect(run.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(18959);
    expect(run.value("form-3804-cr", "0.part2.4_credit_claimed_current_year")).toBe(17419);
  });
});

describe("FTB 3540 with FTB 3801-CR: leonin", () => {
  const researchOnly = leonin.facts.filter((fact) => !fact.key.includes("fulton-housing"));

  it("without Schedule P (540) the passive credit takes the tax the FTB 3540 credit leaves", () => {
    const run = evaluate(leonin, [...researchOnly, solarCarryover(leonin, 4000)]);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(4684);
    expect(run.value("form-540", "line.43_credit_code")).toBe("196");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(4000);
    // The research credit allowed is 1,200; the tax left is 4,684 − 4,000.
    expect(run.value("form-540", "line.44_credit_code")).toBe("183");
    expect(run.value("form-540", "line.44_credit_amount")).toBe(684);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });

  it("with Schedule P (540) the passive credits follow line 16, and Schedule S line 2 subtracts each once", () => {
    const run = evaluate(leonin, [
      ...leonin.facts,
      massachusetts(leonin),
      solarCarryover(leonin, 300),
    ]);
    expect([16, 17, 18].map((line) => run.sectionB2(line, "credit_code"))).toEqual([
      "196",
      "183",
      "172",
    ]);
    expect([16, 17, 18].map((line) => run.sectionB2(line, "tax_balance_col_c"))).toEqual([
      4384, 3184, 784,
    ]);
    // 4,684 − 300 − 1,200 − 2,400.
    expect(run.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(784);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(300 + 1200 + 2400 + 163);
  });
});
