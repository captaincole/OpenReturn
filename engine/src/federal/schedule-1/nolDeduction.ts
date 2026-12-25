/*
 * Schedule 1 line 8a: the deduction for NOLs carried from earlier years.
 * "Enter any deduction for an NOL from an earlier year ... as a negative
 * number" (irs-1040-inst-2025::sec::line-8a::b01); "list your NOL deduction as
 * a negative figure on Schedule 1" (irs-172-inst-2025::sec::deducting-a-carryforward::b01).
 * The engine keeps the amount positive, as the other subtractions on the
 * line, and line 9 subtracts it. The carryovers are a stated fact
 * (facts/kinds/netOperatingLoss.ts).
 */

import { unsupported, type Unsupported } from "../../types.js";
import { carryoverTotals, nolDeduction } from "../172/carryforward.js";
import type { Form172FilingInfo } from "../172/filingInfo.js";
import { carryoverMaritalGap } from "../172/marital.js";

export type Info = Pick<
  Form172FilingInfo,
  | "filingStatus"
  | "nolCarryovers"
  | "nolCarryoverGap"
  | "nolSpousesMarriedAllYears"
  | "nolLimitIncome"
>;

/* The earlier losses are allowed in full. Only the later ones need another pass. */
function deductionOf(info: Info): number | Unsupported | undefined {
  if (info.nolCarryoverGap) return unsupported(info.nolCarryoverGap);
  const rows = info.nolCarryovers;
  if (!rows?.length) return undefined;
  const totals = carryoverTotals(rows);
  if (typeof totals === "string") return unsupported(totals);
  if (totals.before2018 === 0 && totals.from2018 === 0) return undefined;
  const marital = carryoverMaritalGap(info.filingStatus, info.nolSpousesMarriedAllYears);
  if (marital) return unsupported(marital);
  if (totals.from2018 === 0) return totals.before2018;
  if (typeof info.nolLimitIncome !== "number") {
    return (
      info.nolLimitIncome ?? unsupported("The 80% limit needs the return figured without the NOL.")
    );
  }
  return nolDeduction(totals, info.nolLimitIncome);
}

export const line8a = (_: unknown, info: Info) => deductionOf(info);

/*
 * Schedule 1 lines 9 and 10, Form 172 line 23 and Form 6251 line 2e must
 * wait while line 8a waits. A calculated zero is a settled amount.
 */
export function line8aHold(line8aValue: unknown, info: Info): Unsupported | "waiting" | undefined {
  const deduction = deductionOf(info);
  if (typeof deduction !== "number") return deduction;
  return typeof line8aValue === "number" ? undefined : "waiting";
}
