/*
 * Form 6251 lines 2f and 2t: the ATNOLD limit and the IDC preference
 * (irs-6251-inst-2025::sec::line-2f-alternative-tax-net-operating-loss::b01–b03,
 * irs-6251-inst-2025::sec::line-2t-intangible-drilling-costs-idcs::b01–b03).
 * The instructions give no example with numbers for either line: these are the
 * rules' own edges.
 */

import { describe, expect, it } from "vitest";
import { line2b, type AmtInfo } from "../../../../src/federal/6251/adjustments.js";
import {
  atnoldAllowed,
  idcPreference,
  line2tPreference,
} from "../../../../src/federal/6251/lines.js";

describe("Form 6251 line 2f ATNOLD limit", () => {
  it.each([
    // label, carryover, outside the limit, AMTI without the ATNOLD, allowed
    ["below 90%: the whole carryover", 7500, 0, 256050, 7500],
    ["at exactly 90%", 90000, 0, 100000, 90000],
    ["above 90%: 90% of AMTI", 150000, 0, 100000, 90000],
    ["AMTI of zero allows nothing", 5000, 0, 0, 0],
    ["negative AMTI allows nothing", 5000, 0, -20000, 0],
    // (1) min(100,000 − 30,000, 90,000) = 70,000; (2) min(30,000, 100,000 − 70,000) = 30,000
    ["losses outside the limit fill up to 100%", 130000, 30000, 100000, 100000],
    // (1) min(20,000, 90,000) = 20,000; (2) min(50,000, 100,000 − 20,000) = 50,000
    ["outside losses reach past 90% when the others are small", 70000, 50000, 100000, 70000],
    // (1) min(0, 90,000) = 0; (2) min(120,000, 100,000) = 100,000
    ["only outside losses: up to 100% of AMTI", 120000, 120000, 100000, 100000],
    [
      "an outside part larger than the carryover counts as the carryover",
      10000,
      25000,
      100000,
      10000,
    ],
  ] as const)("%s", (_, carryover, outside, amti, allowed) => {
    expect(atnoldAllowed(carryover, outside, amti)).toBe(allowed);
  });

  it("never allows more than the carryover or than AMTI", () => {
    for (const [carryover, outside, amti] of [
      [50000, 0, 30000],
      [50000, 50000, 30000],
      [10000, 4000, 1000000],
    ] as const) {
      const allowed = atnoldAllowed(carryover, outside, amti);
      expect(allowed).toBeLessThanOrEqual(carryover);
      expect(allowed).toBeLessThanOrEqual(amti);
    }
  });
});

describe("Form 6251 line 2t IDC preference", () => {
  it.each([
    /* label, excess IDCs, gross income, deductions, preference. Net income 40,000 − (30,000 − 20,000) = 30,000; 65% = 19,500. */
    ["excess less 65% of net income", 20000, 40000, 30000, 500],
    // net income 50,000 − (45,000 − 30,000) = 35,000; 65% = 22,750
    ["geothermal group of the ulin scenario", 30000, 50000, 45000, 7250],
    ["no preference when 65% of net income covers the excess", 10000, 100000, 20000, 0],
    // net income 10,000 − (40,000 − 20,000) = −10,000, counted as 0
    ["a net loss counts as zero income", 20000, 10000, 40000, 20000],
    ["no excess IDCs, no preference", 0, 50000, 10000, 0],
  ] as const)("%s", (_, excessIdc, grossIncome, deductions, preference) => {
    expect(idcPreference({ excessIdc, grossIncome, deductions })).toBe(preference);
  });

  const oilGas = { excessIdc: 100000, grossIncome: 40000, deductions: 100000 };
  // oil and gas: net income 40,000 − 0 = 40,000; 65% = 26,000; preference 74,000
  const geothermal = { excessIdc: 30000, grossIncome: 50000, deductions: 45000 };

  it("adds both groups for a producer that is not independent", () => {
    expect(
      line2tPreference({
        oilGas,
        geothermal,
        independentProducer: false,
        linesOneToThreeWithoutIdc: 100000,
      }),
    ).toBe(74000 + 7250);
  });

  it("an independent producer enters the oil and gas part above 40%", () => {
    // total 100,000 + 74,000 + 7,250 = 181,250; 40% = 72,500; 74,000 − 72,500 = 1,500
    expect(
      line2tPreference({
        oilGas,
        geothermal,
        independentProducer: true,
        linesOneToThreeWithoutIdc: 100000,
      }),
    ).toBe(1500 + 7250);
  });

  it("an independent producer under 40% enters only the geothermal preference", () => {
    expect(
      line2tPreference({
        oilGas,
        geothermal,
        independentProducer: true,
        linesOneToThreeWithoutIdc: 500000,
      }),
    ).toBe(7250);
  });

  it("a total of zero or less limits nothing", () => {
    expect(
      line2tPreference({ oilGas, independentProducer: true, linesOneToThreeWithoutIdc: -200000 }),
    ).toBe(74000);
  });

  it("at the 40% edge the excess is zero", () => {
    // pref 74,000 = 40% of 185,000: lines 1b to 3 without it are 111,000
    expect(
      line2tPreference({ oilGas, independentProducer: true, linesOneToThreeWithoutIdc: 111000 }),
    ).toBe(0);
  });
});

/*
 * Line 2b (irs-6251-inst-2025::sec::line-2b-refund-of-taxes::b01): the state or
 * local income tax refund on Schedule 1 line 1, plus the stated line 8z refunds,
 * as a negative amount. It takes out only what line 1b took in.
 */
describe("Form 6251 line 2b", () => {
  type Line2bForm = Parameters<typeof line2b>[0];
  const formWith = (scheduleOneLine1: number | undefined) =>
    ({ "schedule-1.0.line.1": scheduleOneLine1 }) as unknown as Line2bForm;
  const infoWith = (taxRefundsOnLine8z?: number) =>
    ({ amtAdjustments: { taxRefundsOnLine8z } }) as unknown as AmtInfo;

  it.each([
    // label, Schedule 1 line 1, line 8z refunds, line 2b
    ["Schedule 1 line 1 blank and no line 8z refund: blank", undefined, undefined, undefined],
    ["Schedule 1 line 1 blank: the line 8z refund only", undefined, 600, -600],
    ["a Schedule 1 line 1 refund alone", 300, undefined, -300],
    ["both added", 300, 600, -900],
    ["a zero Schedule 1 line 1 adds nothing", 0, undefined, undefined],
  ] as const)("%s", (_, line1, line8z, expected) => {
    expect(line2b(formWith(line1), infoWith(line8z))).toBe(expected);
  });
});
