/*
 * Form 8995 line 6 and Form 8995-A line 28: "Qualified REIT dividends and
 * publicly traded partnership (PTP) income or (loss)". The component is "20%
 * of your qualified REIT dividends and qualified PTP income or loss
 * (including your share of qualified REIT dividends and qualified PTP income
 * or loss from RPEs)" (irs-8995a-inst-2025::sec::determining-your-reit-ptp::b01;
 * usc-26-2025::sec::s199a::b-1). The amount adds 1099-DIV box 5 and each
 * K-1 statement's section 199A dividends and qualified PTP income or loss,
 * cents kept. A loss can make it negative: Form 8995-A line 30 floors it and
 * line 40 carries the loss.
 */

import { isDividendFactKey } from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { isLossOrDeduction, isPortfolio } from "../passThrough/itemTypes.js";
import { entityTitle, type PassThroughEntity, type PassThroughItem } from "../passThrough/items.js";
import {
  receivedOnReturn,
  routedOnReturn,
  withReceived,
  type ReceivedItem,
} from "../passThrough/receipts.js";
import type { RoutedEntity } from "../passThrough/routing.js";
import { qbiIncomeMayExceedThreshold } from "./incomeBound.js";

/* A loss or deduction of the business itself: not portfolio, not a charitable contribution. */
export const isBusinessLoss = (item: PassThroughItem) =>
  isLossOrDeduction(item.type, item.amount) &&
  !isPortfolio(item.type) &&
  item.type !== "charitable_contribution";

export const lossTotal = (items: PassThroughItem[]) =>
  sum(...items.filter(isBusinessLoss).map((item) => Math.abs(item.amount ?? 0)));

/* 1099-DIV box 5, cents kept. Undefined with no 1099-DIV. */
function form1099ReitDividends(inputs: ResolverInputs): number | undefined {
  const divs = factsInCategory(inputs, "investment_income").filter((row) =>
    isDividendFactKey(row.key),
  );
  return divs.length > 0
    ? sum(...divs.map((row) => (row.value as { box5?: unknown }).box5))
    : undefined;
}

/*
 * A K-1 statement's section 199A dividends
 * (irs-1120sk1-inst-2025::sec::box-17-other-information::b13) and qualified
 * PTP income or loss (partnership statements). Undefined with neither.
 */
function statementAmount(entity: PassThroughEntity): number | undefined {
  const statement = entity.k1.section199A;
  if (
    statement?.section199ADividends === undefined &&
    statement?.qualifiedPtpIncome === undefined
  ) {
    return undefined;
  }
  return sum(statement.section199ADividends, statement.qualifiedPtpIncome);
}

const statementReitPtp = ({ entity }: ReceivedItem) => statementAmount(entity);

/*
 * Why a K-1's qualified PTP income or loss is not figured, or undefined:
 * - a PTP loss while a limit holds back part of the K-1's losses: only the
 *   allowed part is qualified, and the statement's amount is the whole year's;
 * - PTP income of a specified service trade or business when taxable income
 *   may be above the threshold: it counts only below it, and the phase-in is
 *   Schedule A (Form 8995-A) Part II, which the engine does not fill.
 */
function ptpGapOf(routed: RoutedEntity, inputs: ResolverInputs): string | undefined {
  const statement = routed.entity.k1.section199A;
  const ptp = statement?.qualifiedPtpIncome ?? 0;
  if (ptp === 0 || routed.kind === "waiting") return undefined;
  const title = entityTitle(routed.entity);
  const current = routed.allowed.filter((item) => item.fromPriorYear !== true);
  if (ptp < 0 && lossTotal(current) < lossTotal(routed.entity.items)) {
    return `${title}: a limit holds back part of the K-1's losses, and the allowed part of its qualified PTP loss is not modeled.`;
  }
  if (statement?.specifiedService === true && qbiIncomeMayExceedThreshold(inputs)) {
    return `${title}: qualified PTP income of a specified service trade or business, with taxable income that may be above the threshold, needs Schedule A (Form 8995-A) Part II, which is not modeled.`;
  }
  return undefined;
}

/*
 * The line's amount: undefined with nothing, and while a K-1 waits; the gap
 * when a K-1 is unsupported or its PTP part is (ptpGapOf).
 */
export function reitPtpWithK1s(inputs: ResolverInputs): number | Unsupported | undefined {
  const own = form1099ReitDividends(inputs);
  const receipt = receivedOnReturn(inputs, "qbi");
  const ptpGap = routedOnReturn(inputs)
    .map((routed) => ptpGapOf(routed, inputs))
    .find((gap) => gap !== undefined);
  if (ptpGap !== undefined) return unsupported(ptpGap);
  const withK1 = withReceived(own, receipt, statementReitPtp);
  const anyK1 =
    receipt.kind !== "received" ||
    receipt.items.some((received) => (statementReitPtp(received) ?? 0) !== 0);
  return anyK1 ? withK1 : own;
}

/*
 * The amount as a number, for the must-file and form-choice bounds. While a
 * K-1's PTP part is a gap, the statements' amounts as printed: the form files
 * and its line shows the gap.
 */
export function qualifiedReitDividends(inputs: ResolverInputs): number | undefined {
  const amount = reitPtpWithK1s(inputs);
  if (typeof amount === "number") return amount;
  const own = form1099ReitDividends(inputs);
  const ptpGap = routedOnReturn(inputs).some((routed) => ptpGapOf(routed, inputs) !== undefined);
  if (!ptpGap) return own;
  return sum(own, ...routedOnReturn(inputs).map(({ entity }) => statementAmount(entity)));
}
