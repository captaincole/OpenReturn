/*
 * Source: 2025 Schedule CA (540) instructions, line 5: adjustments "generally
 * are necessary because of the difference between California and federal law
 * relating to depreciation methods, special credits, and accelerated
 * write-offs", and LLCs and partnerships report the California amounts on
 * Schedule K-1 (565) or (568)
 * (ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01, ::b02).
 * The base is the synthetic juilin scenario (an S corporation K-1 on Schedule
 * E), moved to California.
 */

import { describe, expect, it } from "vitest";
import {
  CA_BUSINESS_LOSS_LIMIT_KEYS,
  makeK1HoldingFactKey,
  makeRentalFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { juilinScenario as base } from "../../../../scenarios/synthetic/juilin/index.js";

const CA_KEYS = ["decisions.scope.must_file_ca_540", "decisions.scope.ca_residency"];
const RENTAL = makeRentalFactKey("mayene-street");
const HOLDING = base.facts.find((row) => row.key.startsWith(makeK1HoldingFactKey("")))!.key;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const NO_CARRYOVER: TaxFactRow = {
  ...base.facts[0]!,
  id: "f-no-carryover",
  category: "other",
  key: CA_BUSINESS_LOSS_LIMIT_KEYS.priorYearCarryover,
  value: 0,
};

/* The rental's California depreciation is the federal amount; the K-1 holding states its column (c) total. */
function withAnswers(adjustment: number | undefined) {
  return (row: TaxFactRow): TaxFactRow => {
    if (row.key === RENTAL) {
      return { ...row, value: { ...(row.value as object), californiaDepreciation: 2600 } };
    }
    if (row.key === HOLDING && adjustment !== undefined) {
      return {
        ...row,
        value: { ...(row.value as object), californiaScheduleEAdjustment: adjustment },
      };
    }
    return row;
  };
}

function inCalifornia(
  adjustment: number | undefined,
  extra: AIDecisionRow[] = [],
  extraFacts: TaxFactRow[] = [],
) {
  const result = evaluateScenario({
    filing: { id: "schedule-ca-line-5-k1-test", taxYear: base.taxYear },
    facts: [...base.facts.map(withAnswers(adjustment)), NO_CARRYOVER, ...extraFacts],
    decisions: [
      ...base.decisions.filter((row) => !CA_KEYS.includes(row.decisionKey)),
      decision("decisions.scope.must_file_ca_540", true),
      decision("decisions.scope.ca_residency", "full_year"),
      ...extra,
    ],
  });
  const field = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0]!)?.fields.find((entry) => entry.fieldId === fieldId)
      ?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.filingInfo.missingInputs?.["schedule-ca"] ?? [];
  return { value, field, missing };
}

describe("Schedule CA line 5 with a K-1 and no FTB 3801", () => {
  it("adds a K-1's $8,000 California adjustment in column C", () => {
    const { value } = inCalifornia(8000);
    expect(value("schedule-ca.0.line.b5_additions")).toBe(8000);
  });

  it("subtracts a negative adjustment in column B", () => {
    const { value } = inCalifornia(-1200);
    expect(value("schedule-ca.0.line.b5_subtractions")).toBe(1200);
    expect(value("schedule-ca.0.line.b5_additions")).toBeUndefined();
  });

  it("waits for the K-1's California adjustment and asks for it", () => {
    const { value, missing } = inCalifornia(undefined);
    expect(value("schedule-ca.0.line.b5_additions")).toBeUndefined();
    expect(missing).toContain(HOLDING);
  });
});

describe("Schedule CA line 5 with a K-1 and FTB 3801 filed", () => {
  const answer = (key: string, value: unknown, category = "other"): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category,
    key,
    value,
  });

  // 10 December re-check (schedule-ca-F22): with FTB 3801 filed the K-1's column (c) is not asked.
  it("leaves Part I's totals and Form 540 line 17 blank behind line 5's gap, not waiting", () => {
    const { field, missing } = inCalifornia(
      undefined,
      [
        decision("decisions.scope.must_file_3801", true),
        decision("decisions.scope.must_file_schedule_d_ca", false),
      ],
      [
        answer("ca_passive.prior_year_unallowed_loss.mayene-street", 0, "rental"),
        answer("ca_business_loss_limit.other_business_income", 0),
        answer("ca_employee_classification.classified_as_employee", false),
      ],
    );
    expect(missing).not.toContain(HOLDING);
    expect(field("schedule-ca.0.line.b5_additions")).toMatchObject({ unsupported: true });
    for (const line of [
      "schedule-ca.2.line.b10_additions",
      "schedule-ca.3.line.c27_additions",
      "form-540.line.17_ca_agi",
    ]) {
      expect(field(line), line).toMatchObject({ ok: false, behindGap: {} });
    }
  });
});
