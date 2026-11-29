/*
 * FTB 3531 on a Form 540NR return: line 8a is a named gap (the credit limits
 * of Form 540NR are not figured for it), Form 540NR's credit lines carry the
 * gap, and line 10b goes on line 73 ("Form 540NR ... line 73",
 * ca-3531-inst-2025::sec::line-10b-amount-of-previously-used-recaptured-credit::b01).
 * The part-year resident pritalle is the base.
 */

import { describe, expect, it } from "vitest";
import { pritalleScenario as base } from "../../../../scenarios/synthetic/pritalle/index.js";
import { competesRows, evaluate, isGap, reasonOf } from "./helpers.js";

const rows = competesRows(base);
const K1 = {
  entityName: "Delta Breeze Robotics LP",
  entityIdType: "fein" as const,
  entityId: "843531907",
  agreementNumber: "240918-0001",
  yearEarned: 2025,
  credit: 5000,
};

describe("FTB 3531 on Form 540NR", () => {
  it("files, and line 8a and Form 540NR line 63 are named gaps", () => {
    const run = evaluate(base, [...base.facts, rows.passThrough("k1", K1), rows.carryovers([])]);
    expect(run.files("form-3531")).toBe(true);
    expect(run.line("7_total_available_credit")).toBe(5000);
    expect(reasonOf(run.field("form-3531.0.line.8a_credit_claimed"))).toContain("540NR");
    expect(isGap(run.field("form-540nr.2.line.63_tax_after_credits"))).toBe(true);
  });

  it("puts line 10b on line 73", () => {
    const facts = [
      ...base.facts,
      rows.carryovers([]),
      rows.recapture({ recaptured: 3000, previouslyUsed: 1200 }),
    ];
    const run = evaluate(base, facts);
    expect(run.value("form-540nr.2.line.73_other_taxes_credit_recapture")).toBe(1200);
  });

  it("leaves line 73 blank without the facts", () => {
    const run = evaluate(base, base.facts);
    expect(run.files("form-3531")).toBe(false);
    expect(run.value("form-540nr.2.line.73_other_taxes_credit_recapture")).toBeUndefined();
  });
});
