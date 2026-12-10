/*
 * The expenses IRC 280E disallows on a business's Schedule C: line 28 plus
 * line 30 as the lines are figured without the rule. California gives them
 * back to a licensee on Schedule CA (540) line 3 column B
 * (state/ca/schedule-ca/section280E.ts).
 */

import type { BusinessFactValue, ScopedDepreciation } from "../../facts/index.js";
import { homeOfficeActualGap, sharedHomeGap } from "../8829/lines.js";
import { businessInterestGap } from "../8990/receivers.js";
import { line13Depreciation } from "./attachments.js";
import {
  HOME_OFFICE_GAP,
  homeOfficeExpenses,
  homeOfficeGap,
  profitBeforeLossRules,
  totalExpenses,
} from "./lines.js";
import { deniedBy280E, withoutSection280E } from "./subjectTo280E.js";
import { carAndTruckGap, carAndTruckHeld } from "./vehicles.js";

export type DisallowedExpenses =
  | { kind: "amount"; amount: number; profitWithout280E: number | undefined }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

/* A case the Schedule C lines do not handle, for the lines as figured without 280E. */
function expenseGap(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const line13 = line13Depreciation(business);
  if (line13.kind === "gap") return line13.reason;
  const interest = businessInterestGap(business);
  if (interest !== undefined && interest !== "waits") return interest.reason;
  const section179d = (business.depreciation as ScopedDepreciation | undefined)?.section179dGap;
  const office = homeOfficeGap(business, onReturn);
  return (
    section179d ??
    carAndTruckGap(business) ??
    business.wageCreditGap ??
    (business.homeOfficeActual ? homeOfficeActualGap(business.homeOfficeActual) : undefined) ??
    sharedHomeGap(business, onReturn) ??
    (office ? HOME_OFFICE_GAP[office] : undefined)
  );
}

/* Whether a line the disallowed amount adds still waits for an answer. */
function expenseWaits(business: BusinessFactValue, line30: number | undefined): boolean {
  const hasOffice = business.homeOffice !== undefined || business.homeOfficeActual !== undefined;
  return (
    business.sellsGoods === undefined ||
    line13Depreciation(business).kind !== "amount" ||
    businessInterestGap(business) === "waits" ||
    carAndTruckHeld(business) ||
    (hasOffice && line30 === undefined)
  );
}

/*
 * For the business at `index` of the return's businesses: Schedule C line 28
 * plus line 30 as figured without IRC 280E, and line 29 less line 30 on the
 * same figures. 0 for a business the rule does not reach.
 */
export function disallowedExpenses(
  onReturn: readonly BusinessFactValue[],
  index: number,
): DisallowedExpenses {
  const own = onReturn[index];
  if (own === undefined || !deniedBy280E(own)) {
    return { kind: "amount", amount: 0, profitWithout280E: undefined };
  }
  const view = withoutSection280E(onReturn);
  const business = view[index]!;
  const gap = expenseGap(business, view);
  if (gap) return { kind: "gap", reason: gap };
  const line28 = totalExpenses(business);
  const line30 = homeOfficeExpenses(business, view);
  if (expenseWaits(business, line30)) return { kind: "waits" };
  const amount = (line28 ?? 0) + (line30 ?? 0);
  return { kind: "amount", amount, profitWithout280E: profitBeforeLossRules(business, view) };
}
