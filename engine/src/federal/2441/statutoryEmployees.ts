/*
 * A statutory employee's earned income for lines 4 and 5: "If you are filing
 * Schedule C (Form 1040) as a statutory employee, the amount shown on line 1 of
 * the schedule" (irs-2441-inst-2025::sec::lines-4-and-5::b02). Its W-2 box 1
 * is not on Form 1040 line 1z, and its net profit is not self-employment
 * earnings: it is on Schedule 1 line 3 but never on Schedule SE
 * (irs-1040sc-inst-2025::sec::line-31::b03).
 */

import { businessesOnReturn, isStatutoryEmployeeBusiness, ownerOf } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { netProfit } from "../schedule-c/lines.js";

export interface StatutoryEmployeeIncome {
  /* The taxpayer's statutory employee Schedules C, line 1 added (each rounded, as printed). */
  taxpayerLine1: number;
  /* Every statutory employee Schedule C's line 31 on the return; undefined while one waits. */
  netProfit?: number;
}

/* Undefined with no statutory employee's W-2 on the return. */
export function statutoryEmployeeIncome(
  inputs: ResolverInputs,
): StatutoryEmployeeIncome | undefined {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  const statutory = businesses.filter((business) => isStatutoryEmployeeBusiness(business.value));
  if (statutory.length === 0) return undefined;
  const onReturn = businesses.map((business) => business.value);
  const profits = statutory.map((business) => netProfit(business.value, onReturn));
  const taxpayers = statutory.filter((business) => ownerOf(business.value) === "taxpayer");
  return {
    taxpayerLine1: sum(...taxpayers.map((business) => roundDollars(business.value.grossReceipts))),
    netProfit: profits.includes(undefined) ? undefined : sum(...profits),
  };
}
