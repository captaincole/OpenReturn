/*
 * Law audit 8995-a-F15 and F17: Form 8995-A Part IV combines lines, and a
 * line it combines that is a gap or waits is never a $0. "30 Total qualified
 * REIT dividends and PTP income. Combine lines 28 and 29"; "35 Subtract line
 * 34 from line 33" (irs-8995a-face-2025::sec::face-part-iv::b01). The deduction
 * is the lesser of the QBI component and 20% of taxable income less net capital
 * gain (usc-26-2025::sec::s199a::a).
 */

import { describe, expect, it } from "vitest";
import { makeDividendFactKey, makeW2FactKey } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { line30, line32, line35, line39 } from "../../../../src/federal/8995-a/partIV.js";
import { evaluateScenario } from "../../../../src/index.js";
import { unsupported } from "../../../../src/types.js";
import { denaScenario as dena } from "../../../scenarios/synthetic/dena/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: dena.userId,
  taxYear: dena.taxYear,
  category,
  key,
  value,
  sourceNote: "unit test",
  createdAt: "2026-12-02T00:00:00Z",
});

/*
 * F17: a REIT-only filer, wages of $250,000 and $20,000 of 1099-DIV box 5,
 * with no filing status yet, so Form 1040 line 12e and Form 8995-A line 33
 * wait. Line 32 is 4,000; line 39 must wait too, not be $0.
 */
describe("8995-a-F17: line 33 waits", () => {
  const facts = [
    ...dena.facts.filter((fact) => fact.category === "identity"),
    row("wages", makeW2FactKey("employer"), {
      employerName: "Employer",
      employerEin: "00-0000001",
      box1: 250000,
      box2: 50000,
      box3: 176100,
      box5: 250000,
    }),
    row("investment_income", makeDividendFactKey("fund"), {
      payerName: "Fund",
      box1a: 20000,
      box5: 20000,
    }),
  ];
  const result = evaluateScenario({
    filing: { id: "8995-a-part-iv", taxYear: dena.taxYear },
    facts,
    decisions: dena.decisions.filter(
      (each) => each.decisionKey !== "decisions.scope.filing_status",
    ),
    authEmail: null,
  });
  const field = (line: string) =>
    result.forms.get("form-8995-a")?.fields.find((each) => each.fieldId === `form-8995-a.${line}`)
      ?.result;

  it("files Form 8995-A with line 32 of 4,000", () => {
    expect(result.forms.get("form-8995-a")?.mustFile).toMatchObject({ ok: true, value: true });
    expect(field("1.line.32")).toMatchObject({ ok: true, value: 4000 });
  });

  it("leaves lines 35 and 39 blank while line 33 waits", () => {
    expect(field("1.line.33")).toMatchObject({ ok: false });
    expect(field("1.line.35")).toMatchObject({ ok: false });
    expect(field("1.line.39")).toMatchObject({ ok: false });
  });
});

describe("8995-a-F15 and F17: the Part IV lines read a gap", () => {
  const gap = unsupported("A K-1's section 199A dividends are not known.");

  it("line 30 is line 28's gap, not 0", () => {
    expect(line30({ "1.line.28": gap }, {})).toEqual(gap);
  });

  it("line 30 waits while a K-1 on the QBI route waits", () => {
    expect(line30({}, { qualifiedReitDividendsWaits: true })).toBeUndefined();
    expect(line30({}, {})).toBe(0);
  });

  // 20,000 of line 27 and a gap on line 31: the gap, not 20,000.
  it("line 32 is line 31's gap", () => {
    expect(line32({ "1.line.27": 20000, "1.line.31": gap })).toEqual(gap);
  });

  it("line 35 is line 33's gap, and waits with it", () => {
    expect(line35({ "1.line.33": gap, "1.line.34": 0 })).toEqual(gap);
    expect(line35({ "1.line.34": 0 })).toBeUndefined();
    expect(line35({ "1.line.33": 284250, "1.line.34": 4250 })).toBe(280000);
  });

  it("line 39 adds line 38, and carries line 37's gap", () => {
    expect(line39({ "1.line.37": 4000 }, false)).toBe(4000);
    expect(line39({ "1.line.37": 4000, "1.line.38": 500 }, false)).toBe(4500);
    expect(line39({ "1.line.37": gap }, false)).toEqual(gap);
    expect(line39({ "1.line.37": 4000 }, true)).toBeUndefined();
  });
});
