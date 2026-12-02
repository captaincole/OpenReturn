/*
 * Schedule C (Form 8995-A) line 2, the qualified business net loss carryforward
 * from prior years (irs-8995a-inst-2025::sec::line-2::b01): the stated amount
 * (last year's line 6), a K-1's carried qualified loss allowed this year, the
 * must-file rule it triggers (::schedule-c-form-8995-a-loss-netting-and::b01),
 * and the gaps. Built on ivara (a shop and a QBI fourplex, $24,000 carried) and
 * gareth (an S corporation K-1 with a $12,000 carried qualified loss).
 */

import { describe, expect, it } from "vitest";
import {
  makeSCorporationK1FactKey,
  QBI_LOSS_CARRYFORWARD_KEY,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8995AScheduleCInfo } from "../../../../src/federal/8995-a-schedule-c/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { garethScenario } from "../../../scenarios/synthetic/gareth/index.js";
import { ivaraScenario } from "../../../scenarios/synthetic/ivara/index.js";
import type { Scenario } from "../../../types.js";

const FORM = "form-8995-a-schedule-c";
const FOURPLEX = "rental.property.cedar-elm-fourplex";

type Line = number | string | boolean | "gap" | undefined;

function evaluate(scenario: Scenario, facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const evaluated = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const lines: Record<string, Line> = {};
  for (const [formId, form] of evaluated.forms) {
    for (const field of form.fields) {
      const result = field.result as { ok: boolean; value?: Line; unsupported?: boolean };
      lines[field.fieldId] = result.ok ? result.value : result.unsupported ? "gap" : undefined;
    }
    lines[`${formId}.files`] = evaluated.filingInfo.mustFile?.[formId]?.value;
  }
  return lines;
}

const pin = (scenario: Scenario, key: string, decision: unknown) =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision,
    rationale: "Pinned by the test.",
  });

/* ivara with the carryforward replaced (undefined: no fact) and the fourplex changed. */
function ivara(carried: number | undefined, fourplex: Partial<RentalFactValue> = {}) {
  const facts = ivaraScenario.facts
    .filter((fact) => carried !== undefined || fact.key !== QBI_LOSS_CARRYFORWARD_KEY)
    .map((fact) => {
      if (fact.key === QBI_LOSS_CARRYFORWARD_KEY) return { ...fact, value: carried };
      if (fact.key !== FOURPLEX) return fact;
      return { ...fact, value: { ...(fact.value as RentalFactValue), ...fourplex } };
    });
  return evaluate(ivaraScenario, facts, ivaraScenario.decisions);
}

describe("line 2 from the stated carryforward (ivara)", () => {
  it("files the schedule with no loss this year, and nets line 2 against both rows", () => {
    const lines = ivara(24000);
    expect(lines[`${FORM}.files`]).toBe(true);
    expect(lines[`${FORM}.0.line.2_prior_year_carryforward`]).toBe(24000);
    expect(lines[`${FORM}.0.line.3_total_losses`]).toBe(24000);
    expect(lines[`${FORM}.0.line.1_col_c_adjusted_qbi_a`]).toBe(23268);
    expect(lines[`${FORM}.0.line.1_col_c_adjusted_qbi_b`]).toBe(59687);
    expect(lines["form-8995-a.0.line.2_a"]).toBe(23268);
    expect(lines["form-8995-a.0.line.2_b"]).toBe(59687);
    expect(lines["form-1040.line.13a"]).toBe(16591);
  });

  it("without it, nothing files and Form 8995-A takes each row's QBI whole", () => {
    const lines = ivara(undefined);
    expect(lines[`${FORM}.files`]).toBe(false);
    expect(lines["form-8995-a.0.line.2_a"]).toBe(30000);
    expect(lines["form-8995-a.0.line.2_b"]).toBe(76955);
    // 20% of 30,000 = 6,000 (under 2.5% of the $300,000 UBIA); 20% of 76,955 = 15,391.
    expect(lines["form-1040.line.13a"]).toBe(21391);
  });

  it("a stated 0 is no carryforward", () => {
    const lines = ivara(0);
    expect(lines[`${FORM}.files`]).toBe(false);
    expect(lines["form-1040.line.13a"]).toBe(21391);
  });

  it("carries the rest to next year when it is more than the income", () => {
    const lines = ivara(150000);
    expect(lines[`${FORM}.0.line.4_total_income`]).toBe(106955);
    expect(lines[`${FORM}.0.line.5_losses_netted`]).toBe(106955);
    expect(lines[`${FORM}.0.line.6_net_loss_carryforward`]).toBe(43045);
    expect(lines[`${FORM}.0.line.1_col_c_adjusted_qbi_a`]).toBe(0);
    expect(lines[`${FORM}.0.line.1_col_c_adjusted_qbi_b`]).toBe(0);
    expect(lines["form-8995-a.0.line.2_a"]).toBe(0);
  });

  it("is a gap with every line that adds it when a QBI rental has a suspended loss", () => {
    const lines = ivara(24000, { priorYearUnallowedLoss: 5000 });
    for (const line of [
      "0.line.2_prior_year_carryforward",
      "0.line.3_total_losses",
      "0.line.5_losses_netted",
      "0.line.6_net_loss_carryforward",
      "0.line.1_col_b_loss_netting_b",
      "0.line.1_col_c_adjusted_qbi_b",
    ]) {
      expect(lines[`${FORM}.${line}`], line).toBe("gap");
    }
    expect(lines["form-8995-a.0.line.2_b"]).toBe("gap");
  });
});

describe("the must-file rule", () => {
  const inputs = (facts: TaxFactRow[], decisions: AIDecisionRow[]) =>
    makeResolverInputs({
      facts,
      decisions: decisions.map((row) => ({ decisionKey: row.decisionKey, decision: row.decision })),
    });

  it("names the carryforward as the reason it files", () => {
    const resolution = resolve8995AScheduleCInfo(
      inputs(ivaraScenario.facts, ivaraScenario.decisions),
    ).mustFile?.[FORM];
    expect(resolution?.value).toBe(true);
    expect(resolution?.derivation?.triggeredByFactKeys).toEqual([QBI_LOSS_CARRYFORWARD_KEY]);
  });

  it("does not file when Form 8995 figures the deduction (Form 8995 line 3 takes it)", () => {
    const decisions = [
      ...ivaraScenario.decisions,
      pin(ivaraScenario, "decisions.scope.must_file_8995_a", false),
    ];
    const info = resolve8995AScheduleCInfo(inputs(ivaraScenario.facts, decisions));
    expect(info.mustFile?.[FORM]?.value).toBe(false);
  });

  it("an explicit decision still wins", () => {
    const decisions = [
      ...ivaraScenario.decisions,
      pin(ivaraScenario, `decisions.scope.must_file_8995_a_schedule_c`, false),
    ];
    const lines = evaluate(ivaraScenario, ivaraScenario.facts, decisions);
    expect(lines[`${FORM}.files`]).toBe(false);
  });
});

describe("a K-1's carried qualified loss on line 2 (gareth on Form 8995-A)", () => {
  const decisions = [
    ...garethScenario.decisions,
    pin(garethScenario, "decisions.scope.must_file_8995_a", true),
  ];
  const lines = evaluate(garethScenario, garethScenario.facts, decisions);

  it("files the schedule and puts the 12,000 on line 2", () => {
    expect(lines[`${FORM}.files`]).toBe(true);
    expect(lines[`${FORM}.0.line.1_col_a_qbi_a`]).toBe(45000);
    expect(lines[`${FORM}.0.line.2_prior_year_carryforward`]).toBe(12000);
    expect(lines[`${FORM}.0.line.1_col_b_loss_netting_a`]).toBe(12000);
    expect(lines[`${FORM}.0.line.1_col_c_adjusted_qbi_a`]).toBe(33000);
  });

  it("gives Form 8995-A line 2 the same 33,000 that Form 8995 line 4 has", () => {
    expect(lines["form-8995-a.0.line.2_a"]).toBe(33000);
    expect(lines["form-8995-a.1.line.39"]).toBe(6600);
  });

  it("is a gap when the K-1's QBI is a gap: its carried part is not known either", () => {
    // A statement with W-2 wages and no QBI amount (qbi/resolveInfo.ts NO_QBI_GAP).
    const facts = garethScenario.facts.map((fact) => {
      if (fact.key !== makeSCorporationK1FactKey("kore-springs-stables")) return fact;
      const k1 = fact.value as { section199A: Record<string, unknown> };
      const { qualifiedBusinessIncome: _dropped, ...statement } = k1.section199A;
      return { ...fact, value: { ...k1, section199A: statement } };
    });
    const gapLines = evaluate(garethScenario, facts, decisions);
    expect(gapLines[`${FORM}.0.line.2_prior_year_carryforward`]).toBe("gap");
    expect(gapLines[`${FORM}.0.line.3_total_losses`]).toBe("gap");
  });

  it("with the schedule decided off, the K-1 column is a gap", () => {
    const off = [
      ...decisions,
      pin(garethScenario, "decisions.scope.must_file_8995_a_schedule_c", false),
    ];
    const gapLines = evaluate(garethScenario, garethScenario.facts, off);
    expect(gapLines["form-8995-a.0.line.2_a"]).toBe("gap");
  });
});
