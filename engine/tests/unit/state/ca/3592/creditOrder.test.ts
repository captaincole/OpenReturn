/*
 * The College Access Tax Credit next to the other Schedule P (540) Section B2
 * credits: after FTB 3809's TTA credit (toveine), before FTB 3801-CR's
 * passive credits (leonin), line 19 with four Section B2 credits (kiruna),
 * and a gap when lines 16 to 19 are full. The DECISION in state/ca/3592/creditUsed.ts sets the order.
 */

import { describe, expect, it } from "vitest";
import {
  CA_COLLEGE_ACCESS_KEYS,
  CA_COMPETES_KEYS,
  makeCaCompetesPassThroughFactKey,
  makeCaFilmCreditFactKey,
  type CaFilmCreditFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import { leoninScenario } from "../../../../scenarios/synthetic/leonin/index.js";
import { toveineScenario } from "../../../../scenarios/synthetic/toveine/index.js";
import type { Scenario } from "../../../../types.js";

function withCarryover(scenario: Scenario, amount: number): TaxFactRow[] {
  return [
    ...scenario.facts,
    {
      id: "f-college-carryover",
      userId: scenario.userId,
      taxYear: scenario.taxYear,
      category: "other",
      key: CA_COLLEGE_ACCESS_KEYS.carryover,
      value: amount,
      sourceNote: "test",
      createdAt: "2026-11-28T00:00:00Z",
    },
  ];
}

function evaluate(scenario: Scenario, facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3592-order-test", taxYear: scenario.taxYear },
    facts,
    decisions: decisions ?? scenario.decisions,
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

describe("after the TTA credit (toveine)", () => {
  it("takes line 17 and the tax the TTA credit leaves, before the PTE credit", () => {
    const before = evaluate(toveineScenario, toveineScenario.facts);
    const run = evaluate(toveineScenario, withCarryover(toveineScenario, 1000));
    expect(run.sectionB2(16, "credit_code")).toBe("210");
    expect(run.sectionB2(17, "credit_code")).toBe("235");
    expect(run.sectionB2(17, "credit_used_col_b")).toBe(1000);
    const left = before.sectionB2(16, "tax_balance_col_c") as number;
    expect(run.sectionB2(17, "tax_balance_col_c")).toBe(left - 1000);
    expect(run.value("form-3592", "0.line.6a_credit_claimed")).toBe(1000);
    const pteBefore = before.value("schedule-p", "3.part3.21_pte_elective_tax_credit_used_col_b");
    expect(run.value("schedule-p", "3.part3.21_pte_elective_tax_credit_used_col_b")).toBe(
      (pteBefore as number) - 1000,
    );
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(
      before.value("form-540", "line.45_schedule_p_credits"),
    );
  });
});

describe("before the passive credits (leonin)", () => {
  it("attaches Schedule P (540) as a third credit and takes line 16 first", () => {
    const run = evaluate(leoninScenario, withCarryover(leoninScenario, 2000));
    expect(run.files("schedule-p")).toBe(true);
    expect([16, 17, 18].map((line) => run.sectionB2(line, "credit_code"))).toEqual([
      "235",
      "183",
      "172",
    ]);
    expect(run.sectionB2(16, "credit_used_col_b")).toBe(2000);
    const tax = run.value("form-540", "line.35_total_tax_after_credits") as number;
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBeLessThanOrEqual(tax);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });

  it("without Schedule P (540), takes the tax before the passive credits too", () => {
    const decisions = [
      ...leoninScenario.decisions,
      decisionRow({
        userId: leoninScenario.userId,
        taxYear: leoninScenario.taxYear,
        key: "decisions.scope.must_file_schedule_p",
        decision: false,
        rationale: "t",
      }),
    ];
    const run = evaluate(leoninScenario, withCarryover(leoninScenario, 2000), decisions);
    expect(run.files("schedule-p")).toBe(false);
    const tax = run.value("form-540", "line.35_total_tax_after_credits") as number;
    expect(run.value("form-3592", "0.line.6a_credit_claimed")).toBe(Math.min(2000, tax));
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(tax);
  });
});

describe("with three Section B2 credits before code 235 (toveine, 3592-F2)", () => {
  const film = (certificateNumber: number, carryoverFromPriorYear: number): TaxFactRow => ({
    id: `f-film-${certificateNumber}`,
    userId: toveineScenario.userId,
    taxYear: toveineScenario.taxYear,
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
    {
      id: "f-competes-k1",
      userId: toveineScenario.userId,
      taxYear: toveineScenario.taxYear,
      category: "state_local_tax",
      key: makeCaCompetesPassThroughFactKey("k1"),
      value: {
        entityName: "Delta Breeze Robotics LP",
        entityIdType: "fein",
        entityId: "843531907",
        agreementNumber: "240918-0001",
        yearEarned: 2025,
        credit,
      },
      sourceNote: "test",
      createdAt: "2026-11-28T00:00:00Z",
    },
    {
      id: "f-competes-carryover",
      userId: toveineScenario.userId,
      taxYear: toveineScenario.taxYear,
      category: "state_local_tax",
      key: CA_COMPETES_KEYS.carryovers,
      value: [],
      sourceNote: "test",
      createdAt: "2026-11-28T00:00:00Z",
    },
  ];

  it("places code 235 on Schedule P (540) Section B2 line 19", () => {
    const run = evaluate(toveineScenario, [
      ...withCarryover(toveineScenario, 2000),
      film(7500, 500),
      ...competes(600),
    ]);
    expect(run.sectionB2(16, "credit_code")).toBe("239");
    expect(run.sectionB2(17, "credit_code")).toBe("210");
    expect(run.sectionB2(18, "credit_code")).toBe("233");
    expect(run.sectionB2(19, "credit_code")).toBe("235");
    expect(run.sectionB2(19, "credit_amount_col_a")).toBe(2000);
    expect(run.sectionB2(19, "credit_used_col_b")).toBe(1625);
    expect(run.sectionB2(19, "credit_carryover_col_d")).toBe(375);
    expect(run.value("form-3592", "0.line.6a_credit_claimed")).toBe(1625);
    expect(run.value("form-3592", "0.line.7_credit_carryover_future_years")).toBe(375);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(15476);
  });

  it("is a named gap when four Section B2 credits fill lines 16 to 19 before code 235", () => {
    const run = evaluate(toveineScenario, [
      ...withCarryover(toveineScenario, 2000),
      film(7500, 500),
      film(8100, 400),
      ...competes(600),
    ]);
    const claimed = run.field("form-3592", "0.line.6a_credit_claimed") as {
      unsupported?: boolean;
    };
    expect(claimed.unsupported).toBe(true);
  });
});

describe("with four Section B2 credits (kiruna)", () => {
  it("fills lines 16 to 19 and flows to Form 540 line 45", () => {
    const run = evaluate(kirunaScenario, withCarryover(kirunaScenario, 500));
    expect(run.sectionB2(16, "credit_code")).toBe("235");
    expect(run.sectionB2(19, "credit_code")).toBe("172");
    const line45 = run.field("form-540", "line.45_schedule_p_credits") as {
      ok?: boolean;
      unsupported?: boolean;
    };
    expect(line45.unsupported).not.toBe(true);
    expect(typeof run.value("form-540", "line.45_schedule_p_credits")).toBe("number");
  });

  it("is a named gap with a fifth Section B2 credit, never a dropped credit", () => {
    const film: CaFilmCreditFactValue = {
      certificateNumber: 7501,
      yearIssued: 2023,
      copyrightRegistrationNumber: "PAu-7501",
      source: "generated",
      credit: 0,
      carryoverFromPriorYear: 1000,
    };
    const facts = [
      ...withCarryover(kirunaScenario, 500),
      {
        id: "f-film-5th",
        userId: kirunaScenario.userId,
        taxYear: kirunaScenario.taxYear,
        category: "other",
        key: makeCaFilmCreditFactKey("film1"),
        value: film,
        sourceNote: "test",
        createdAt: "2026-11-28T00:00:00Z",
      },
    ];
    const run = evaluate(kirunaScenario, facts);
    const line45 = run.field("form-540", "line.45_schedule_p_credits") as { unsupported?: boolean };
    expect(line45.unsupported).toBe(true);
  });
});
