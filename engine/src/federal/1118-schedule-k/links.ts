/*
 * What Form 1118 reads from Schedule K (QUESTIONS.md, "Links to join").
 * Form 1118, Schedule B, Part II, line 5 is "the amount from Schedule K
 * (Form 1118), line 3, column (xiv), plus the amount from Schedule I (Form
 * 1118), Part III, line 3" (irs-1118-inst-2025::sec::line-5::b01). Line 3
 * needs only the filer's carryover history, never Form 1118's own lines, so
 * Form 1118 can read it with no loop.
 */

import {
  getForm1118ScheduleKFacts,
  scheduleKFactKeyOfCategory,
  type Form1118CategoryFact,
  type Form1118ScheduleKValue,
} from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { lineCells } from "./figures.js";
import {
  SCHEDULE_K_MUST_FILE_KEY,
  canCarryOver,
  isScheduleKComplete,
  statedCarryoverWithoutAnswers,
} from "./filing.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Line 3, column (xiv) of one category's answers. Blank when no year has an
 * amount, and when the copy is unsupported (its reason is on the copy).
 */
export function scheduleKLine3ColumnXiv(stated: Form1118ScheduleKValue): number | undefined {
  return lineCells(stated, undefined).adjustedCarryover;
}

/*
 * The Schedule K part of Form 1118, Schedule B, Part II, line 5, for one
 * category:
 * - stated: Schedule K does not file for the category (its decision is false),
 *   so Form 1118's own `carryover` answer stays the part;
 * - amount: line 3, column (xiv), undefined for section 951A / RBT 951A
 *   categories where section 904(c) carryovers are disallowed (26 CFR section
 *   1.904-2(a)), or the gap of a copy the engine cannot compute;
 * - waits: the category's answers are missing or not well formed, or Form
 *   1118 states a carryover with no history (filing.ts), so Form 1118 waits;
 * - waitsIfExcess: no answers and no stated carryover; the schedule asks for
 *   the answers only when the category has excess foreign taxes this year,
 *   which Form 1118 tells from its own lines (filing.ts, hasExcessForeignTaxes).
 */
export type ScheduleKPart =
  | { kind: "stated" }
  | { kind: "amount"; value: number | undefined | Unsupported }
  | { kind: "waits"; key: string }
  | { kind: "waitsIfExcess"; key: string };

const KEY_GAP = (gap: string) =>
  `Schedule B, Part II, line 5 takes Schedule K (Form 1118), line 3, column (xiv) (irs-1118-inst-2025::sec::line-5::b01), which the engine cannot compute: ${gap}`;

export function scheduleKPartOf(
  facts: ReadonlyArray<FactRow>,
  decisionByKey: ReadonlyMap<string, unknown>,
  category: Form1118CategoryFact,
): ScheduleKPart {
  const decision = decisionByKey.get(SCHEDULE_K_MUST_FILE_KEY);
  if (!canCarryOver(category)) return { kind: "amount", value: undefined };
  if (decision === false) return { kind: "stated" };
  const all = getForm1118ScheduleKFacts(facts);
  const fact = all.find((each) => each.categoryKey === category.key);
  if (fact !== undefined) {
    if (!isScheduleKComplete(fact.value)) return { kind: "waits", key: fact.key };
    const { adjustedCarryover, gap } = lineCells(fact.value, undefined);
    return {
      kind: "amount",
      value: gap === undefined ? adjustedCarryover : unsupported(KEY_GAP(gap)),
    };
  }
  const key = scheduleKFactKeyOfCategory(category.key);
  if (statedCarryoverWithoutAnswers([category], all).length > 0) return { kind: "waits", key };
  // With the decision, a category with no answers prints its current year alone (no carryover).
  if (decision === true) return { kind: "amount", value: undefined };
  return { kind: "waitsIfExcess", key };
}

/* Form 1118, Schedule B, Part II, line 5's Schedule K part, for one category fact (corporate_ftc.category.<slug>). */
export function form1118Line5FromScheduleK(
  facts: ReadonlyArray<FactRow>,
  categoryKey: string,
): number | undefined {
  const fact = getForm1118ScheduleKFacts(facts).find((each) => each.categoryKey === categoryKey);
  return fact === undefined ? undefined : scheduleKLine3ColumnXiv(fact.value);
}
