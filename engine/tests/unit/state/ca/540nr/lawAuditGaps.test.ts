/*
 * Law audit findings 540nr-F4, F9, F12, F18 and F41: a line that takes a gap
 * of a form the engine figures for Form 540 only is blank behind that gap,
 * never a total that counts it as $0, and line 121 offsets line 103 against
 * the contributions. The synthetic malind scenario (a part-year resident) is
 * the base.
 */

import { describe, expect, it } from "vitest";
import { makeCaContributionFactKey } from "../../../../../src/facts/index.js";
import { malindScenario as base } from "../../../../scenarios/synthetic/malind/index.js";
import { evaluateVariant, type FieldResult } from "./variant.js";

const NR = "form-540nr.";

/* A line that names the form's gap, or is blank behind it: never an amount. */
const namesGap = (result: FieldResult | undefined, name: string) => {
  expect(result?.ok).toBe(false);
  const reason = result?.behindGap?.reason ?? result?.reason;
  expect(reason).toContain(name);
};

describe("540nr-F4: FTB 3541's refundable credit needed", () => {
  const run = evaluateVariant(base, {}, { "decisions.scope.must_file_3541": true });
  it.each([
    "2.line.84_motion_picture_production_credit",
    "2.line.88_total_payments",
    "2.line.92_payments_after_isr_penalty",
    "4.line.125_refund_or_no_amount_due",
  ])("%s names FTB 3541, not a total without it", (line) => {
    namesGap(run.field(`${NR}${line}`), "FTB 3541");
  });
});

describe("540nr-F9: a Schedule CA (540NR) Part II subtraction from FTB 3885A", () => {
  const run = evaluateVariant(base, {}, { "decisions.scope.must_file_3885a": true });
  it.each([
    "1.line.14_ca_adjustments_subtractions",
    "1.line.17_agi_all_sources",
    "1.line.19_total_taxable_income",
    "2.line.74_total_tax",
  ])("%s is blank behind FTB 3885A's gap", (line) => {
    namesGap(run.field(`${NR}${line}`), "FTB 3885A");
  });
});

describe("540nr-F12: Schedule CA (540NR) Part III line 9 from FTB 3526", () => {
  const run = evaluateVariant(base, {}, { "decisions.scope.must_file_3526": true });
  it.each(["1.line.18_deductions", "1.line.19_total_taxable_income"])(
    "%s is blank behind FTB 3526's gap",
    (line) => {
      namesGap(run.field(`${NR}${line}`), "FTB 3526");
    },
  );
});

describe("540nr-F18: the FTB 5805 penalty on line 123", () => {
  const run = evaluateVariant(base, {}, { "decisions.scope.must_file_5805": true });
  it.each([
    "4.line.123_underpayment_estimated_tax",
    "4.line.124_total_amount_due",
    "4.line.125_refund_or_no_amount_due",
  ])("%s names FTB 5805, not a total without the penalty", (line) => {
    namesGap(run.field(`${NR}${line}`), "FTB 5805");
  });
});

describe("540nr-F41: line 121 adds the contributions and offsets line 103", () => {
  it("contributions above the overpayment: line 121 is line 120 less line 103", () => {
    const run = evaluateVariant(base, { [makeCaContributionFactKey(423)]: 1000 });
    const line103 = run.value(`${NR}2.line.103_overpaid_tax_available`) as number;
    const line120 = run.value(`${NR}3.line.120_total_contributions`) as number;
    // $1,000 to code 423 with malind's code 400 (capped by its worksheet) and code 401.
    expect(line120).toBeGreaterThan(1000);
    expect(line103).toBeGreaterThan(0);
    expect(run.value(`${NR}4.line.121_amount_you_owe`)).toBe(line120 - line103);
    expect(run.value(`${NR}4.line.124_total_amount_due`)).toBe(line120 - line103);
  });
});
