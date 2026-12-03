/*
 * FTB 3461 Part I lines that read California's own amounts: line 3, Schedule
 * CA line 7a with its columns B and C (law audit 3461-F5), and line 8,
 * California's answer (3461-F6). egeanin is the base: a $5,000 business
 * capital loss on the shipyard's K-1 and a $6,000 business recovery on
 * Schedule 1 line 8.
 */

import { describe, expect, it } from "vitest";
import {
  CA_BUSINESS_LOSS_LIMIT_KEYS,
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  CAPITAL_LOSS_CARRYOVER_KEYS,
} from "../../../../../src/facts/index.js";
import { partIReads, type Info } from "../../../../../src/state/ca/3461/figures.js";
import { isUnsupportedResult } from "../../../../../src/state/ca/3801/context.js";
import { egeaninScenario as egeanin } from "../../../../scenarios/synthetic/egeanin/index.js";
import { COLUMN_C_8P, decision, evaluate, L14A, L16, LINE, withFact, without } from "./evaluate.js";

const LINE_3 = LINE("3_schedule_ca_section_a_line_7a");
const LINE_8 = LINE("8_other_trade_or_business_income");
const SCHEDULE_D_CA = "decisions.scope.must_file_schedule_d_ca";

describe("line 3: Schedule CA line 7a, column A minus column B plus column C (ca-3461-face-2025::sec::face-part-i::b01)", () => {
  it("asks the Schedule D (540) decision with no Schedule D (540), and waits for it", () => {
    const undecided = {
      ...egeanin,
      decisions: egeanin.decisions.filter((row) => row.decisionKey !== SCHEDULE_D_CA),
    };
    const run = evaluate(undecided);
    expect(run.files("schedule-d-ca")).toBe(false);
    expect(run.pendingDecisions).toContain(SCHEDULE_D_CA);
    expect(run.value(LINE_3)).toBeUndefined();
    expect(run.reason(LINE_3)).toBeUndefined();
    expect(run.value(L16)).toBeUndefined();
    expect(run.value(COLUMN_C_8P)).toBeUndefined();
  });

  it("is Schedule CA's gap when line 7a has an amount and nothing asks the decision", () => {
    const info = {
      mustFile: {},
      form3461: {
        federal: { gaps: {} },
        otherBusinessIncome: null,
        noCapitalDifference: false,
        capitalDifferenceAsked: false,
      },
    } as unknown as Info;
    const line3 = partIReads({ "form-1040.line.7a": -3000 }, info).line3;
    expect(isUnsupportedResult(line3)).toBe(true);
    expect(isUnsupportedResult(line3) && line3.reason).toContain(SCHEDULE_D_CA);
    const blank = partIReads({}, info).line3;
    expect(blank).toBeNull();
  });

  it("takes column A alone when the return states that California's capital gains are the federal ones", () => {
    expect(evaluate(egeanin).value(LINE_3)).toBe(-3000);
  });

  it("waits while Schedule D (540) waits for the California carryover (never 0 for columns B and C)", () => {
    const facts = withFact(egeanin.facts, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm, 2000);
    const run = evaluate(egeanin, facts, [decision(egeanin, SCHEDULE_D_CA, true)]);
    expect(run.files("schedule-d-ca")).toBe(true);
    expect(run.pending).toContain(CA_CAPITAL_LOSS_CARRYOVER_KEY);
    expect(run.value(LINE_3)).toBeUndefined();
    expect(run.reason(LINE_3)).toBeUndefined();
    expect(run.value(L16)).toBeUndefined();
  });
});

describe("line 8: California's amount (ca-3461-inst-2025::sec::line-8::b01)", () => {
  it("takes California's answer, not the federal one", () => {
    const facts = withFact(egeanin.facts, CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome, 0);
    const run = evaluate(egeanin, facts);
    expect(run.value("form-461.0.line.8_other_business_income_loss")).toBe(6000);
    expect(run.value(LINE_8)).toBeUndefined();
    // -605,000 less the $6,000 that California does not tax.
    expect(run.value(L14A)).toBe(-611000);
    expect(run.value(L16)).toBe(-298000);
    expect(run.value(COLUMN_C_8P)).toBe(298000);
  });

  it("asks California's amount when the federal answer names one, and waits for it", () => {
    const facts = without(egeanin.facts, CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome);
    const run = evaluate(egeanin, facts);
    expect(run.pending).toContain(CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome);
    expect(run.value(LINE_8)).toBeUndefined();
    expect(run.value(L16)).toBeUndefined();
    expect(run.value(COLUMN_C_8P)).toBeUndefined();
  });

  it("is blank with no federal answer and no California one", () => {
    const facts = without(
      without(egeanin.facts, CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome),
      "business_loss_limit.other_business_income",
    );
    const run = evaluate(egeanin, facts);
    expect(run.pending).not.toContain(CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome);
    expect(run.value(LINE_8)).toBeUndefined();
    expect(run.value(L14A)).toBe(-611000);
  });
});
