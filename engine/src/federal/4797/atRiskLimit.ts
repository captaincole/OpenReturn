/*
 * Form 4797 with the at-risk limit of a Schedule C business. "If you report a
 * loss on an asset used in an activity for which you are not at risk, in whole
 * or in part, see the Instructions for Form 6198"
 * (irs-4797-inst-2025::sec::special-rules::b01). Form 6198 line 2b takes the
 * business's Form 4797 gains and losses combined (schedule-c/atRisk.ts, from
 * the sale facts, so Form 6198 needs nothing Form 4797 figures), and "a portion
 * of each such deduction or loss item is allowed ... The remaining portion of
 * each deduction or loss item from the activity is disallowed and must be
 * carried over to next year" (irs-6198-inst-2025::sec::part-iv-deductible-loss::b02).
 * The disallowed part of line 2b comes off the business's loss rows on line 2
 * or 10, in proportion to each row's loss, as Form 6198 splits its line 21.
 * Losses from passive activities meet the at-risk rules first (special-rules::b01),
 * so the passive limit (passiveLimit.ts) reads these rows.
 */

import { businessesOnReturn, type BusinessFactValue } from "../../facts/index.js";
import { prorateDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  FORM_4797_SALES,
  businessNeedsForm6198,
  figureBusinessForm6198,
} from "../schedule-c/atRisk.js";
import { profitBeforeLossRules } from "../schedule-c/lines.js";
import { isLossRow } from "./activityLimits.js";
import type { PlacedProperty } from "./properties.js";

export interface AtRiskLimited {
  /* The properties with each business's disallowed loss taken off its loss rows. */
  placed: PlacedProperty[];
  /* The facts whose amounts at risk Form 6198 waits on: lines 7 to 18b wait. */
  waitsOn: string[];
  gap?: string;
}

/* What Form 6198 does to one business's loss rows. */
type BusinessLimit =
  | { kind: "gap"; reason: string }
  | { kind: "waits"; factKeys: string[] }
  | { kind: "shares"; shares: Array<[number, number]> };

/* Each loss row's part of the disallowed loss, in proportion to its loss. */
function disallowedShares(
  placed: PlacedProperty[],
  rows: number[],
  disallowed: number,
): Array<[number, number]> {
  const losses = rows.map((index) => {
    const each = placed[index];
    return each.part === "part_iii" ? 0 : -each.row.gainOrLoss;
  });
  return prorateDollars(disallowed, losses).map((share, at) => [rows[at], share]);
}

/* One business's Form 6198 and the part of its line 2b loss that is not allowed. */
function businessLimit(
  business: { key: string; value: BusinessFactValue },
  values: BusinessFactValue[],
  placed: PlacedProperty[],
  rows: number[],
): BusinessLimit {
  const { key, value } = business;
  const beforeAtRisk = profitBeforeLossRules(value, values);
  if (beforeAtRisk === undefined) {
    return {
      kind: "gap",
      reason: `${key}: a loss on line 2 or 10 from a business with some investment not at risk goes through Form 6198 (irs-4797-inst-2025::sec::special-rules::b01), whose line 1 is Schedule C line 29 less line 30, and that line is not figured.`,
    };
  }
  if (!businessNeedsForm6198(value, beforeAtRisk)) return { kind: "shares", shares: [] };
  const outcome = figureBusinessForm6198(value, beforeAtRisk, key);
  if (outcome.kind === "unsupported")
    return { kind: "gap", reason: `Form 6198: ${outcome.reason}` };
  if (outcome.kind === "waiting") return { kind: "waits", factKeys: outcome.factKeys };
  const sales = outcome.figures.entries.find((entry) => entry.source === FORM_4797_SALES);
  const disallowed = -(sales?.carried ?? 0);
  return {
    kind: "shares",
    shares: disallowed > 0 ? disallowedShares(placed, rows, disallowed) : [],
  };
}

/*
 * The properties after the at-risk limit of each Schedule C business with some
 * investment not at risk (line 32b) and a loss row. A gap while Schedule C line
 * 29 less line 30 (Form 6198 line 1) is blank, or for a case Form 6198 does not
 * figure; waits while the amounts at risk are missing.
 */
export function withBusinessAtRiskLimit(
  inputs: ResolverInputs,
  joint: boolean,
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
): AtRiskLimited {
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  const values = businesses.map((each) => each.value);
  const rowsOf = (key: string) =>
    placed.flatMap((each, index) => (activities[index] === key && isLossRow(each) ? [index] : []));
  const limits = businesses
    .filter((each) => each.value.allInvestmentAtRisk === false && rowsOf(each.key).length > 0)
    .map((each) => businessLimit(each, values, placed, rowsOf(each.key)));
  const gap = limits.flatMap((each) => (each.kind === "gap" ? [each.reason] : []))[0];
  const waitsOn = limits.flatMap((each) => (each.kind === "waits" ? each.factKeys : []));
  const shares = new Map(limits.flatMap((each) => (each.kind === "shares" ? each.shares : [])));
  const limited = placed.map((each, index) => {
    const share = shares.get(index);
    if (share === undefined || each.part === "part_iii") return each;
    return { ...each, row: { ...each.row, gainOrLoss: each.row.gainOrLoss + share } };
  });
  return { placed: limited, waitsOn, gap };
}
