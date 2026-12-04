/*
 * Form 1040 line 27a through the product path, for EIC Worksheet B on a joint
 * return: "If you are married filing a joint return, include your spouse's
 * amounts, if any, with yours to figure the amounts to enter in Parts 1
 * through 3" (irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b01);
 * line 4b combines lines 1e, 2c, 3 and 4a (::b02).
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../src/facts/index.js";
import { worksheetCredit } from "../../src/federal/schedule-eic/credit.js";
import { settle, type Shape } from "./eicHarness.js";

const business = (owner: "taxpayer" | "spouse", receipts: number): BusinessFactValue => ({
  owner,
  activity: `Lawn care (${owner})`,
  code: "561730",
  name: `Lawn care (${owner})`,
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: receipts,
  allInvestmentAtRisk: true,
});

const joint = (wages: number, taxpayer: number, spouse: number): Shape => ({
  status: "married_filing_jointly",
  dependent: "nephew",
  wages,
  extra: {
    [makeBusinessFactKey("mine")]: business("taxpayer", taxpayer),
    [makeBusinessFactKey("theirs")]: business("spouse", spouse),
  },
});

describe("EIC Worksheet B adds the spouse's self-employment on a joint return", () => {
  it("Part 2: each spouse's Schedule C profit, with no Schedule SE", () => {
    // $200 and $300 of profit: neither reaches $400 on Schedule SE line 4c.
    const { outcome } = settle(joint(10_000, 200, 300));
    expect(outcome).toEqual({
      kind: "credit",
      amount: worksheetCredit(10_500, 10_500, 1, true),
    });
  });

  it("Part 1: both spouses' Schedules SE, less each half of SE tax", () => {
    // $6,000 less $424 and $3,000 less $212 (Schedule SE line 13): line 4b $8,364.
    const { outcome } = settle(joint(0, 6_000, 3_000));
    expect(outcome).toEqual({ kind: "credit", amount: worksheetCredit(8_364, 8_364, 1, true) });
    expect(worksheetCredit(8_364, 8_364, 1, true)).not.toBe(worksheetCredit(8_576, 8_576, 1, true));
  });

  it("Parts 1 and 2 together: the taxpayer's Schedule SE and the spouse's small profit", () => {
    // $6,000 less $424 on Part 1, and the spouse's $300 on Part 2: line 4b $5,876.
    const { outcome } = settle(joint(0, 6_000, 300));
    expect(outcome).toEqual({ kind: "credit", amount: worksheetCredit(5_876, 5_876, 1, true) });
    expect(worksheetCredit(5_876, 5_876, 1, true)).not.toBe(worksheetCredit(5_576, 5_576, 1, true));
  });
});
