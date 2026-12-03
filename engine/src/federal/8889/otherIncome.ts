/*
 * The HSA amounts that are "Other income" on Schedule 1 line 8z, not Form
 * 8889 lines: excess employer contributions that W-2 box 1 does not hold, and
 * the earnings withdrawn with an excess contribution (Form 1099-SA box 2).
 * Block ids are in irs-8889-inst-2025 unless named.
 */

import { isUnsupported } from "../../lineAmount.js";
import { roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { Form8889FilingInfo, HsaHolder } from "./filingInfo.js";
import { excessEmployerContributions } from "./lines.js";
import { files8889, form8889Lines } from "./results.js";

/*
 * The holder's excess employer contributions: line 9 over line 8 less line 10
 * (::excess-employer-contributions::b01). 0 with no employer contribution;
 * undefined while line 8 waits; the gap of line 8 or 9 when one has one.
 */
export function excessEmployerOf(
  info: Form8889FilingInfo,
  holder: HsaHolder,
): number | Unsupported | undefined {
  const lines = form8889Lines(info, holder);
  const line9 = lines["0.line.9_employer_contributions"];
  if (isUnsupported(line9)) return line9;
  if (typeof line9 !== "number" || line9 <= 0) return 0;
  const line8 = lines["0.line.8_add_lines_6_and_7"];
  if (isUnsupported(line8)) return line8;
  if (typeof line8 !== "number") return undefined;
  const line10 = lines["0.line.10_qualified_hsa_funding_distributions"];
  return excessEmployerContributions(line8, line9, typeof line10 === "number" ? line10 : undefined);
}

/*
 * "If the excess was not included in income on Form W-2, you must report it as
 * 'Other income' on your tax return" (::excess-employer-contributions::b01):
 * the holder's amount for line 8z, undefined while the box 1 answer or line 8
 * waits (missing.ts asks the answer).
 */
function employerIncomeOf(
  info: Form8889FilingInfo,
  holder: HsaHolder,
): number | Unsupported | undefined {
  const excess = excessEmployerOf(info, holder);
  if (excess === undefined || isUnsupported(excess) || excess <= 0) return excess;
  if (holder.excessEmployerInWages === undefined) return undefined;
  return holder.excessEmployerInWages ? 0 : excess;
}

/* The two line 8z items, each over every Form 8889 of the return. */
export interface HsaOtherIncome {
  employerExcess: number;
  excessEarnings: number;
}

/*
 * The items, undefined while one waits, or the first gap. The earnings: "You
 * also withdraw any income earned on the withdrawn contributions and include
 * the earnings in 'Other income' on your tax return for the year you withdraw
 * the contributions and earnings" (::excess-contributions-you-make::b01;
 * usc-26-2025::sec::s223::f-3, "shall be included in the gross income ... for
 * the taxable year in which it is received"): Form 1099-SA box 2, cents kept
 * across the forms and the total rounded.
 */
export function hsaOtherIncome(info: Form8889FilingInfo): HsaOtherIncome | Unsupported | undefined {
  const holders = files8889(info) ? (info.hsaHolders ?? []) : [];
  const employer = holders.map((holder) => employerIncomeOf(info, holder));
  const gap = employer.find(isUnsupported);
  if (gap !== undefined) return gap;
  if (employer.some((amount) => amount === undefined)) return undefined;
  return {
    employerExcess: sum(...employer),
    excessEarnings: roundDollars(sum(...holders.map((holder) => holder.excessEarnings))),
  };
}

/* Line 8z with the HSA items added; a gap stays, and a wait makes the line wait. */
export function withHsaOtherIncome(
  info: Form8889FilingInfo,
  own: number | Unsupported | undefined,
): number | Unsupported | undefined {
  if (isUnsupported(own)) return own;
  const hsa = hsaOtherIncome(info);
  if (hsa === undefined || isUnsupported(hsa)) return hsa;
  const amount = hsa.employerExcess + hsa.excessEarnings;
  return amount > 0 ? sum(own, amount) : own;
}

/* The line 8z type entries of the HSA items, each with its amount. */
export function hsaOtherIncomeItems(
  info: Form8889FilingInfo,
): Array<{ description: string; amount: number }> {
  const hsa = hsaOtherIncome(info);
  if (hsa === undefined || isUnsupported(hsa)) return [];
  return [
    { description: "Excess employer HSA contributions", amount: hsa.employerExcess },
    { description: "Earnings on excess HSA contributions", amount: hsa.excessEarnings },
  ].filter((item) => item.amount > 0);
}

/* The excess employer contributions that federal income already holds (box 1 or line 8z): Schedule CA reads it. */
export function employerExcessInFederalIncome(info: Form8889FilingInfo): number {
  const holders = files8889(info) ? (info.hsaHolders ?? []) : [];
  const amounts = holders.map((holder) => excessEmployerOf(info, holder));
  return sum(...amounts.map((amount) => (typeof amount === "number" ? amount : 0)));
}
