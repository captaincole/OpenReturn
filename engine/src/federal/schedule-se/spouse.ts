/*
 * The spouse's self-employment on a joint return. "If both spouses have
 * self-employment income, each must file a separate Schedule SE ... Enter the
 * combined SE tax on Schedule 2 (Form 1040), line 4"
 * (irs-1040sse-inst-2025::sec::joint-returns::b01), and the tax on a joint
 * return "shall be the sum of the taxes computed under such chapter on the
 * separate self-employment income of each spouse" (usc-26-2025::sec::s6017::text).
 * The engine's Schedule SE is the taxpayer's. A spouse's Schedule SE would be
 * a second copy of the form, and every reader of Schedule SE (Form 8959, the
 * QBI forms, the earned income of the credits) would need its amounts, so a
 * spouse with net earnings of $400 or more is a named gap on the lines that
 * add both spouses' tax: Schedule 2 lines 4 and 21, Schedule 1 line 15.
 * The must-file question of the taxpayer's Schedule SE stays open as before
 * (resolveInfo.ts); the gap is what a decided answer leaves.
 */

import {
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  ownerOf,
  type BusinessFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { netProfit, tentativeProfit } from "../schedule-c/lines.js";
import { farmsTotal } from "../schedule-f/totals.js";
import type { ScheduleSEFilingInfo } from "./filingInfo.js";
import { MIN_NET_EARNINGS, netEarnings } from "./lines.js";

export const SPOUSE_SELF_EMPLOYMENT_GAP =
  "The spouse on this joint return has a business or farm with net earnings from self-employment of $400 or more: the spouse files a separate Schedule SE and its tax adds to Schedule 2 line 4 (irs-1040sse-inst-2025::sec::joint-returns::b01), and the engine figures only the taxpayer's Schedule SE.";

/*
 * "none": no spouse's business or farm on a joint return, or net earnings under
 * $400. "waits": a spouse's line 31 or line 34 is not known yet. "gap": the
 * spouse owes self-employment tax the engine does not figure.
 */
export type SpouseSelfEmployment = "none" | "waits" | "gap";

/* Line 31, or 0 for a business whose blank line 31 can only be a limited loss (line 29 below 0). */
function businessProfit(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  const profit = netProfit(business, onReturn);
  if (profit !== undefined) return profit;
  return (tentativeProfit(business) ?? 0) < 0 ? 0 : undefined;
}

/* The spouse's self-employment on this return, from the spouse's Schedule C and Schedule F facts. */
export function spouseSelfEmployment(inputs: ResolverInputs): SpouseSelfEmployment {
  if (filingStatusOf(inputs) !== "married_filing_jointly") return "none";
  const { businesses } = businessesOnReturn(inputs.facts, true);
  const onReturn = businesses.map((business) => business.value);
  const spouseBusinesses = businesses.filter((business) => ownerOf(business.value) === "spouse");
  const spouseFarms = farmsOnReturn(inputs.facts, true).farms.filter(
    (farm) => farmOwnerOf(farm.value) === "spouse",
  );
  if (spouseBusinesses.length === 0 && spouseFarms.length === 0) return "none";
  const farm = farmsTotal(spouseFarms);
  if (farm?.kind === "gap") return "gap";
  const profits = spouseBusinesses.map((business) => businessProfit(business.value, onReturn));
  if (farm?.kind === "waits" || profits.some((profit) => profit === undefined)) return "waits";
  const farmProfit = farm?.kind === "amount" ? farm.amount : 0;
  const line3 = sum(...profits, farmProfit);
  return netEarnings(line3) >= MIN_NET_EARNINGS ? "gap" : "none";
}

/*
 * The gap of a line that adds both spouses' self-employment tax or its
 * deduction; undefined when the spouse owes none. While a spouse's line 31
 * waits, the return's income waits too, so the line needs no gap.
 */
export function spouseSelfEmploymentGap(
  info: Pick<ScheduleSEFilingInfo, "spouseSelfEmployment">,
): Unsupported | undefined {
  return info.spouseSelfEmployment === "gap" ? unsupported(SPOUSE_SELF_EMPLOYMENT_GAP) : undefined;
}

/* Schedule 2 files for line 4's gap; undefined while a spouse's line 31 or 34 waits. */
export function spouseOwesSelfEmploymentTax(
  spouse: SpouseSelfEmployment | undefined,
): boolean | undefined {
  if (spouse === "waits") return undefined;
  return spouse === "gap";
}
