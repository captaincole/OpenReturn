/*
 * Form 6251 Part I arithmetic that is more than a copy: the alternative tax net
 * operating loss deduction limit (line 2f) and the intangible drilling costs
 * preference (line 2t). Whole dollars in, whole dollars out.
 */

import type { AmtWellGroup } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";

/* irs-6251-inst-2025::sec::line-2f-alternative-tax-net-operating-loss::b01: "Your ATNOLD is limited to 90% of the result." */
export const ATNOLD_LIMIT_RATE = 0.9;
/* irs-6251-inst-2025::sec::line-2t-intangible-drilling-costs-idcs::b01: a preference "to the extent that the excess IDCs are more than 65% of the net income". */
export const IDC_NET_INCOME_RATE = 0.65;
/* ::b03: an independent producer enters the part of the preference above "40% of the total of lines 1 through 3". */
export const INDEPENDENT_PRODUCER_LIMIT_RATE = 0.4;

/*
 * Line 2f as a positive amount (the line prints it negative):
 * irs-6251-inst-2025::sec::line-2f-alternative-tax-net-operating-loss::b01–b03.
 * amtiWithoutAtnold is the tentative total of lines 1b through 3 with line 2f
 * as zero. Without losses outside the limit: the smaller of the carryover and
 * 90% of that total. With them: (1) the smaller of the other carryovers and 90%,
 * plus (2) the smaller of those losses and 100% of the total less (1). A total of
 * zero or less allows nothing.
 */
export function atnoldAllowed(
  carryover: number,
  outsideLimit: number,
  amtiWithoutAtnold: number,
): number {
  const base = atLeast(0, amtiWithoutAtnold);
  const outside = Math.min(atLeast(0, outsideLimit), carryover);
  const part1 = Math.min(carryover - outside, roundDollars(base * ATNOLD_LIMIT_RATE));
  const part2 = Math.min(outside, base - part1);
  return part1 + part2;
}

/*
 * One group's preference (::b01–b02): the excess IDCs less 65% of the net
 * income from the wells, never below zero. "Determine net income by reducing the
 * gross income ... by the deductions allocable to those wells (reduced by the
 * excess IDCs)". A net loss counts as zero income (QUESTIONS.md).
 */
export function idcPreference(group: AmtWellGroup): number {
  const netIncome = atLeast(0, group.grossIncome - (group.deductions - group.excessIdc));
  return atLeast(0, group.excessIdc - roundDollars(netIncome * IDC_NET_INCOME_RATE));
}

export interface IdcInputs {
  oilGas?: AmtWellGroup;
  geothermal?: AmtWellGroup;
  /* The independent producer exception (::b02); undefined counts as not one. */
  independentProducer?: boolean;
  /* Lines 1b through 3 without line 2t, with line 2f as zero (::b02). */
  linesOneToThreeWithoutIdc: number;
}

/*
 * DECISION (2026-11-29, by the author, 6251-1): "The preference for IDCs from oil
 * and gas wells doesn't apply to taxpayers who are independent producers"
 * (irs-6251-inst-2025::sec::line-2t-intangible-drilling-costs-idcs::b02) against
 * "If the amount of the IDC preference exceeds 40% of the total of lines 1 through
 * 3 ..., enter the excess on line 2t" (::b03), which read alone takes the geothermal
 * preference too. The engine follows b02: the exception, and so its 40% limit, is
 * for the oil and gas preference only, because geothermal wells never have it.
 *
 * Line 2t: "Figure the preference for all oil and gas properties separately from
 * the preference for all geothermal properties" (::b01). For an independent
 * producer, the oil and gas preference counts only above 40% of lines 1b through
 * 3 figured with the whole preference and line 2f as zero (::b02–b03); a total of
 * zero or less limits nothing. The geothermal preference has no exception.
 */
export function line2tPreference(inputs: IdcInputs): number {
  const oilGas = inputs.oilGas === undefined ? 0 : idcPreference(inputs.oilGas);
  const geothermal = inputs.geothermal === undefined ? 0 : idcPreference(inputs.geothermal);
  if (inputs.independentProducer !== true) return oilGas + geothermal;
  const total = atLeast(0, inputs.linesOneToThreeWithoutIdc + oilGas + geothermal);
  const allowed = roundDollars(total * INDEPENDENT_PRODUCER_LIMIT_RATE);
  return atLeast(0, oilGas - allowed) + geothermal;
}
