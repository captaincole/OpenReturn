/*
 * What Form 1118 reads from Schedule K (QUESTIONS.md, "Links to join").
 * Form 1118, Schedule B, Part II, line 5 is "the amount from Schedule K
 * (Form 1118), line 3, column (xiv), plus the amount from Schedule I (Form
 * 1118), Part III, line 3" (irs-1118-inst-2025::sec::line-5::b01). Line 3
 * needs only the filer's carryover history, never Form 1118's own lines, so
 * Form 1118 can read it with no loop.
 */

import { getForm1118ScheduleKFacts, type Form1118ScheduleKValue } from "../../facts/index.js";
import { lineCells } from "./figures.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Line 3, column (xiv) of one category's answers. Blank when no year has an
 * amount, and when the copy is unsupported (its reason is on the copy).
 */
export function scheduleKLine3ColumnXiv(stated: Form1118ScheduleKValue): number | undefined {
  return lineCells(stated, undefined).adjustedCarryover;
}

/* Form 1118, Schedule B, Part II, line 5's Schedule K part, for one category fact (corporate_ftc.category.<slug>). */
export function form1118Line5FromScheduleK(
  facts: ReadonlyArray<FactRow>,
  categoryKey: string,
): number | undefined {
  const fact = getForm1118ScheduleKFacts(facts).find((each) => each.categoryKey === categoryKey);
  return fact === undefined ? undefined : scheduleKLine3ColumnXiv(fact.value);
}
