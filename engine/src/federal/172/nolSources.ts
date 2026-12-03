/*
 * The return's deductions that can make an NOL, for who files Form 172 and for
 * the bound that rules an NOL out (wagesRuleOutNol in lines.ts). "To have an
 * NOL, your loss must generally be caused by deductions from your: Trade or
 * business, Work as an employee ..., Casualty and theft losses resulting from
 * a federally declared disaster, Moving expenses ..., or Rental property"
 * (irs-172-inst-2025::sec::general-instructions::b01). Each is added without
 * any income, positive:
 * - the business losses that reach Form 461 (Schedule C, rentals, farms, the
 *   K-1s, a stated other business loss), with Form 461's own list of the
 *   losses the pass-through bound leaves out (461/otherLosses.ts: a Form 4797
 *   or Form 4684 ordinary loss, Form 4835's farm rental loss, a rental's
 *   prior-year unallowed loss);
 * - the employee business expenses Form 2106 still deducts (reservists,
 *   performing artists, fee-basis officials on Schedule 1 line 12; impairment-
 *   related work expenses on Schedule A line 16);
 * - the Armed Forces moving expenses of Form 3903 (Schedule 1 line 14).
 * Moving expenses for members of the Armed Forces and the rest are business
 * deductions (::line-6-nonbusiness-deductions::b02).
 */

import {
  getArmedForcesMoveFacts,
  getEmployeeBusinessExpensesFacts,
  statutoryEmployeeW2Rows,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { sumW2Box, type ResolverInputs } from "../../resolverInputs.js";
import { resolve2106Info } from "../2106/resolveInfo.js";
import { resolve3903Info } from "../3903/resolveInfo.js";
import { form461OtherLosses } from "../461/otherLosses.js";
import { businessLossesWithoutIncome } from "../461/resolveInfo.js";
import { totalBusinessLosses } from "../passThrough/excessBusinessLoss.js";

export interface NolSources {
  /* The losses and deductions added, positive; only those whose amount is known. */
  losses: number;
  /* An amount is not known yet: the bound cannot rule an NOL out. */
  unknown: boolean;
  /* The facts that made a loss, for the filing rule. */
  factKeys: string[];
  /* A Schedule F is on the return with a loss. */
  farmLoss: boolean;
  /* The K-1 entities on the return. */
  entityKeys: string[];
}

/* Form 2106's deductions; undefined while its totals are not known. 0 with no fact (the resolver is not run). */
function employeeExpenses(inputs: ResolverInputs): { amount?: number; keys: string[] } {
  const facts = getEmployeeBusinessExpensesFacts(inputs.facts);
  if (facts.length === 0) return { amount: 0, keys: [] };
  const totals = resolve2106Info(inputs).form2106Totals;
  const keys = facts.map((fact) => fact.key);
  if (totals === undefined) return { keys };
  return { amount: sum(totals.scheduleOne, totals.performingArts, totals.impairment), keys };
}

/* Form 3903's Schedule 1 line 14; undefined while it cannot be figured. 0 with no move. */
function movingExpenses(inputs: ResolverInputs): { amount?: number; keys: string[] } {
  const moves = getArmedForcesMoveFacts(inputs.facts);
  if (moves.length === 0) return { amount: 0, keys: [] };
  const info = resolve3903Info(inputs);
  return { amount: info.movingExpenseDeduction, keys: moves.map((move) => move.key) };
}

export function nolSources(inputs: ResolverInputs): NolSources {
  const { k1Losses, other, line8Loss, entityKeys } = businessLossesWithoutIncome(inputs);
  const more = form461OtherLosses(inputs);
  const business =
    other === undefined
      ? 0
      : totalBusinessLosses(k1Losses, {
          ...other,
          ordinaryLosses: more.ordinaryLosses,
          otherScheduleELosses: more.otherScheduleELosses,
        }) + line8Loss;
  const employee = employeeExpenses(inputs);
  const moving = movingExpenses(inputs);
  const unknown =
    other === undefined ||
    other.unknownKeys.length > 0 ||
    more.unknownKeys.length > 0 ||
    employee.amount === undefined ||
    moving.amount === undefined;
  return {
    losses: roundDollars(sum(business, employee.amount ?? 0, moving.amount ?? 0)),
    unknown,
    factKeys: [...entityKeys, ...employee.keys, ...moving.keys],
    farmLoss: (other?.farmLosses ?? 0) > 0,
    entityKeys,
  };
}

/*
 * Form W-2 box 1 of the return, without a statutory employee's W-2: its box 1
 * is Schedule C income (facts/kinds/statutoryEmployee.ts), so a Schedule C
 * loss already nets it.
 */
export function wagesOf(inputs: ResolverInputs): number {
  const statutory = statutoryEmployeeW2Rows(inputs.facts).map(({ value }) => value.box1);
  return sumW2Box(inputs, "box1") - sum(...statutory);
}
