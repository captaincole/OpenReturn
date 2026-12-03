/*
 * The business losses that reach Form 461 through forms the pass-through
 * limits never read, for its who-must-file bound (excessBusinessLoss.ts,
 * form461Required) and its list of losing businesses (businessLosses.ts):
 * - line 4, Schedule 1 line 4 (irs-461-inst-2025::sec::line-4::b01): Form
 *   4797 line 18b, or Form 4684's lines 31 and 38a when Form 4797 does not file;
 * - line 5, Schedule 1 line 5 (::line-5::b01): Form 4835's deductible farm
 *   rental loss (Schedule E line 40), and each rental's prior-year unallowed
 *   loss, which Form 8582 may allow this year: "If you had losses or
 *   deductions that were limited under other provisions of the Internal
 *   Revenue Code in prior tax years, those losses or deductions are included
 *   in figuring the amount, if any, of your excess business loss in the
 *   current year" (::ordering-rules::b02).
 * Each is a loss added without any income, positive, so it bounds the line.
 */

import { rentalsOnReturn } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleOneLine4FromForm4684 } from "../4684/receivers.js";
import { resolve4684Info } from "../4684/resolveInfo.js";
import { resolve4797Info } from "../4797/resolveInfo.js";
import { resolve4835Info } from "../4835/resolveInfo.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { BusinessLoss } from "./filingInfo.js";

const lossOf = (amount: unknown) =>
  typeof amount === "number" && amount < 0 ? roundDollars(0 - amount) : 0;

const files = (resolution: { mustFile?: Record<string, { value?: boolean }> }, formId: string) =>
  resolution.mustFile?.[formId]?.value === true;

/*
 * Line 4's loss: Form 4797 line 18b with every passive loss in full (Form 8582
 * can only make it smaller), else Form 4684's ordinary amount. While Form
 * 4797's lines are not known, the form's key is unknown.
 */
function line4Loss(inputs: ResolverInputs): { loss: number; unknownKeys: string[] } {
  const form4797 = resolve4797Info(inputs);
  if (files(form4797, "form-4797")) {
    const line18b = form4797.form4797?.line18b;
    return line18b === undefined
      ? { loss: 0, unknownKeys: ["decisions.scope.must_file_4797"] }
      : { loss: lossOf(line18b), unknownKeys: [] };
  }
  return {
    loss: lossOf(scheduleOneLine4FromForm4684(resolve4684Info(inputs)).amount),
    unknownKeys: [],
  };
}

/* Line 5's losses outside Schedule E Part I's line 21 and the K-1s: farm rentals and carried rental losses. */
function line5Losses(inputs: ResolverInputs): number {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const carried = rentalsOnReturn(inputs.facts, joint).properties.map(
    ({ value }) => value.priorYearUnallowedLoss ?? 0,
  );
  const farmRentals = (resolve4835Info(inputs).farmRentals ?? []).map(({ net }) => lossOf(net));
  return roundDollars(sum(...carried, ...farmRentals));
}

/* The losses on lines 4 and 5 that the pass-through bound leaves out (OtherBusinessLosses). */
export function form461OtherLosses(inputs: ResolverInputs) {
  const line4 = line4Loss(inputs);
  return {
    ordinaryLosses: line4.loss,
    otherScheduleELosses: line5Losses(inputs),
    unknownKeys: line4.unknownKeys,
  };
}

/*
 * The activities with an ordinary loss on Form 4797 (Form 461 line 4), one
 * entry each, keyed by the activity the sale names (a Schedule C business, a
 * rental property); undefined while the amounts are not known. A gap in them
 * is Form 461's line 4 gap.
 */
export function form4797Losses(inputs: ResolverInputs): BusinessLoss[] | undefined {
  const form4797 = resolve4797Info(inputs);
  if (!files(form4797, "form-4797")) return [];
  const activities = form4797.form4797Activities;
  if (activities === undefined || activities.waiting || activities.ordinaryGap) return undefined;
  return activities.amounts
    .filter((amount) => amount.ordinary < 0)
    .map((amount) => ({ key: amount.key }));
}
