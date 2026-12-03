/*
 * Schedule CA (540) line 6 column B: the farm deduction the federal Form 8881
 * credit took off. "No deduction shall be allowed ... for that portion of the
 * qualified startup costs ... equal to ... the credit" and for the employer
 * contributions (usc-26-2025::sec::s45e::e-2), so farmsOnReturn lowers the
 * farm's expense lines (facts/kinds/smallEmployerPlan.ts). California does not
 * apply federal tax credits (ca-rtc-2025::sec::s17024.5::b-9), and line 6
 * adjusts for "the difference between California and federal law relating to
 * ... special credits" (ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01):
 * column B gives the reduction back (schedule-ca-F28).
 */

import { smallEmployerPlanReductions, statedFarmsOnReturn } from "../../../facts/index.js";
import { atLeast, sum } from "../../../money.js";

type FactRows = Parameters<typeof smallEmployerPlanReductions>[0];

/* The amount the Form 8881 credits took off the farms' stated expense lines; 0 with none. */
export function farmPlanCreditReduction(facts: FactRows, joint: boolean): number {
  const reductions = smallEmployerPlanReductions(facts);
  if (reductions.size === 0) return 0;
  const farms = statedFarmsOnReturn(facts, joint).farms;
  return sum(
    ...farms.map((farm) => {
      const stated = (farm.value.expenses ?? {}) as Record<string, unknown>;
      const taken = Object.entries(reductions.get(farm.key) ?? {}).map(([field, amount]) => {
        const before = stated[field];
        return typeof before === "number" ? Math.min(amount, atLeast(0, before)) : 0;
      });
      return sum(...taken);
    }),
  );
}
