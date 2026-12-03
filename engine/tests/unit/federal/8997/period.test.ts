/*
 * Law audit 8949-F17: the 180-day period of a deferral. "the investment in the
 * QOF must have occurred within the 180-day period beginning on the date the
 * deferred gain was realized"
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02;
 * 26 U.S.C. 1400Z-2(a)(1)(A)). The audit's example: a $50,000 long-term gain
 * realized on January 5, 2025 and invested on December 15, 2025 (344 days
 * later) is not deferred.
 */

import { describe, expect, it } from "vitest";
import {
  makeQofInvestmentFactKey,
  qofPeriodStartKeyOf,
  type QofInvestmentFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { qofInvestmentGap, type QofInvestment } from "../../../../src/federal/8997/lines.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { larelleScenario as base } from "../../../scenarios/synthetic/larelle/index.js";

const investment = (
  value: Partial<QofInvestmentFactValue>,
  periodStart?: QofInvestment["periodStart"],
): QofInvestment => ({
  key: "qof_investment.test",
  value: {
    qofEin: "00-0000001",
    dateAcquired: "2025-12-15",
    description: "100 shares",
    deferredGain: { longTerm: 50000 },
    heldAtYearEnd: true,
    ...value,
  },
  periodStart,
});

describe("qofInvestmentGap: the 180-day period", () => {
  it("refuses an investment 344 days after the sale", () => {
    const gap = qofInvestmentGap(investment({}, { longTerm: "2025-01-05" }));
    expect(gap).toContain("outside the 180-day period");
  });

  it("takes the 180th day (the 179th after the first) and refuses the 181st", () => {
    expect(
      qofInvestmentGap(investment({ dateAcquired: "2025-07-03" }, { longTerm: "2025-01-05" })),
    ).toBeUndefined();
    expect(
      qofInvestmentGap(investment({ dateAcquired: "2025-07-04" }, { longTerm: "2025-01-05" })),
    ).toContain("outside the 180-day period");
  });

  it("refuses an investment made before the gain", () => {
    expect(
      qofInvestmentGap(investment({ dateAcquired: "2025-01-04" }, { longTerm: "2025-01-05" })),
    ).toContain("outside the 180-day period");
  });

  it("checks each column against its own start", () => {
    const both = { shortTerm: 1000, longTerm: 1000 };
    const value = { dateAcquired: "2025-08-05", deferredGain: both };
    expect(
      qofInvestmentGap(investment(value, { shortTerm: "2025-03-03", longTerm: "2025-02-10" })),
    ).toBeUndefined();
    expect(
      qofInvestmentGap(investment(value, { shortTerm: "2025-03-03", longTerm: "2025-01-10" })),
    ).toContain("long-term");
  });
});

describe("Form 8997 asks for the start of a deferral's period", () => {
  const evaluate = (facts: TaxFactRow[]) =>
    evaluateScenario({
      filing: { id: "qof-period", taxYear: base.taxYear },
      facts,
      decisions: base.decisions,
      authEmail: null,
    });
  const startKey = qofPeriodStartKeyOf(makeQofInvestmentFactKey("abilene-one"));

  it("asks for it when a deferral of 2025 states none", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== startKey));
    expect(pendingInputs(run).pendingFacts).toContain(startKey);
  });

  it("asks nothing for a deferral of an earlier year or a code F interest", () => {
    const pending = pendingInputs(evaluate(base.facts)).pendingFacts;
    expect(pending.filter((key) => key.endsWith(".period_start"))).toEqual([]);
  });

  it("a stated start more than 180 days before the investment makes the row a gap", () => {
    const late = base.facts.map((fact) =>
      fact.key === startKey ? { ...fact, value: { longTerm: "2024-09-01" } } : fact,
    );
    const form = evaluate(late).forms.get("schedule-d");
    const line10 = form?.fields.find((each) => each.fieldId === "schedule-d.0.line.10_adjustments");
    expect(line10?.result).toMatchObject({ unsupported: true });
  });
});
