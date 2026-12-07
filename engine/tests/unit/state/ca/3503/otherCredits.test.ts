/*
 * FTB 3503's credit with the credits that read the tax it leaves: Schedule S
 * line 2 (the other state tax credit), FTB 3801-CR's passive credits after it
 * in Schedule P (540) Section B2, and FTB 3804-CR's PTE elective tax credit.
 * The credit is a 2024 carryover (line 5) added to the domon and leonin
 * scenarios, so each return's other numbers stay as their tests state them.
 */

import { describe, expect, it } from "vitest";
import {
  CA_COLLEGE_ACCESS_KEYS,
  CA_COMPETES_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  makeCaCompetesPassThroughFactKey,
  makeCaFilmCreditFactKey,
  makeOtherStateTaxFactKey,
  type CaFilmCreditFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { domonScenario as domon } from "../../../../scenarios/synthetic/domon/index.js";
import { leoninScenario as leonin } from "../../../../scenarios/synthetic/leonin/index.js";
import { toveineScenario as toveine } from "../../../../scenarios/synthetic/toveine/index.js";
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

const carryover = (base: Scenario, amount: number) =>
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
    filing: { id: "form-3503-other-credits-test", taxYear: base.taxYear },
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
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const sectionB2 = (line: number, column: string) =>
    value("schedule-p", `3.part3.${line}_${column}`);
  return { field, value, files, sectionB2 };
}

const SCHEDULE_S_LINE_2 = "0.line.2_california_tax_liability";

describe("FTB 3503 with Schedule S and FTB 3804-CR: domon", () => {
  it("Schedule S line 2 and FTB 3804-CR line 4 each take the credit out once", () => {
    const before = evaluate(domon, domon.facts);
    expect(before.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(19959);
    const run = evaluate(domon, [...domon.facts, carryover(domon, 1000)]);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(19959);
    expect(run.value("form-3503", "0.line.7a_credit_claimed")).toBe(1000);
    // Form 540 line 48 without the other state and PTE credits: 19,959 − 1,000.
    expect(run.value("schedule-s", SCHEDULE_S_LINE_2)).toBe(18959);
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(1540);
    // Three credits attach Schedule P (540): code 213 on line 16, then lines 20 and 21.
    expect(run.files("schedule-p")).toBe(true);
    expect(run.sectionB2(16, "credit_code")).toBe("213");
    expect(run.sectionB2(16, "tax_balance_col_c")).toBe(18959);
    // The PTE credit takes what is left: 19,959 − 1,000 − 1,540.
    expect(run.value("form-3804-cr", "0.part2.4_credit_claimed_current_year")).toBe(17419);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });
});

describe("FTB 3503 with FTB 3801-CR: leonin", () => {
  const researchOnly = leonin.facts.filter((fact) => !fact.key.includes("fulton-housing"));

  it("without Schedule P (540) the passive credit takes the tax the heritage credit leaves", () => {
    const run = evaluate(leonin, [...researchOnly, carryover(leonin, 4000)]);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(4684);
    expect(run.value("form-540", "line.43_credit_code")).toBe("213");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(4000);
    // The research credit allowed is 1,200; the tax left is 4,684 − 4,000.
    expect(run.value("form-540", "line.44_credit_code")).toBe("183");
    expect(run.value("form-540", "line.44_credit_amount")).toBe(684);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });

  it("with Schedule P (540) the passive credits follow line 16, and Schedule S line 2 subtracts each once", () => {
    const run = evaluate(leonin, [...leonin.facts, massachusetts(leonin), carryover(leonin, 300)]);
    expect([16, 17, 18].map((line) => run.sectionB2(line, "credit_code"))).toEqual([
      "213",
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

describe("with three Section B2 credits before code 213 (toveine, 3503-F5)", () => {
  const film = (certificateNumber: number, carryoverFromPriorYear: number): TaxFactRow => ({
    id: `f-film-${certificateNumber}`,
    userId: toveine.userId,
    taxYear: toveine.taxYear,
    category: "other",
    key: makeCaFilmCreditFactKey(`film-${certificateNumber}`),
    value: {
      certificateNumber,
      yearIssued: 2023,
      copyrightRegistrationNumber: `PAu-${certificateNumber}`,
      source: "generated",
      credit: 0,
      carryoverFromPriorYear,
    } satisfies CaFilmCreditFactValue,
    sourceNote: "test",
    createdAt: "2026-11-28T00:00:00Z",
  });

  const competes = (credit: number): TaxFactRow[] => [
    row(toveine, "state_local_tax", makeCaCompetesPassThroughFactKey("k1"), {
      entityName: "Delta Breeze Robotics LP",
      entityIdType: "fein",
      entityId: "843531907",
      agreementNumber: "240918-0001",
      yearEarned: 2025,
      credit,
    }),
    row(toveine, "state_local_tax", CA_COMPETES_KEYS.carryovers, []),
  ];

  it("places code 213 on Schedule P (540) Section B2 line 19", () => {
    const run = evaluate(toveine, [
      ...toveine.facts,
      film(7500, 500),
      ...competes(600),
      carryover(toveine, 2000),
    ]);
    expect(run.sectionB2(16, "credit_code")).toBe("239");
    expect(run.sectionB2(17, "credit_code")).toBe("210");
    expect(run.sectionB2(18, "credit_code")).toBe("233");
    expect(run.sectionB2(19, "credit_code")).toBe("213");
    expect(run.sectionB2(19, "credit_amount_col_a")).toBe(2000);
    expect(run.sectionB2(19, "credit_used_col_b")).toBe(1625);
    expect(run.sectionB2(19, "credit_carryover_col_d")).toBe(375);
    expect(run.value("form-3503", "0.line.7a_credit_claimed")).toBe(1625);
    expect(run.value("form-3503", "0.line.8_credit_carryover_future_years")).toBe(375);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(15476);
  });

  it("is a named gap when four Section B2 credits fill lines 16 to 19 before code 213", () => {
    const run = evaluate(toveine, [
      ...toveine.facts,
      film(7500, 500),
      ...competes(600),
      row(toveine, "other", CA_COLLEGE_ACCESS_KEYS.carryover, 300),
      carryover(toveine, 2000),
    ]);
    const claimed = run.field("form-3503", "0.line.7a_credit_claimed") as {
      unsupported?: boolean;
      reason?: string;
    };
    expect(claimed.unsupported).toBe(true);
    expect(claimed.reason).toContain("FTB 3531");
    expect(claimed.reason).toContain("continuation statement");
  });
});
