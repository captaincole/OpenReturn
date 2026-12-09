/*
 * The lines Form 1118 takes from its own Schedules I, J and K (QUESTIONS.md,
 * "Links to join"). One source for each amount: where the instructions say a
 * line is a schedule's line, the line reads that schedule when it files for
 * the category, and the stated answer stays the source only when it does
 * not. A schedule that waits makes Form 1118 wait for the same answers; a
 * schedule's gap is the line's gap.
 *
 * No resolver calls back: Schedule I's resolver and Schedule J's read only
 * the facts and Form 1118's pure figures (figures.ts, complete.ts), and
 * Schedule K's part comes from pure functions on its facts (its links.ts and
 * filing.ts). Schedule K's resolver reads this form's resolver, never the
 * other way round.
 */

import type { Form1118CategoryFact } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { resolve1118ScheduleIInfo } from "../1118-schedule-i/resolveInfo.js";
import { scheduleIResultsOf, type ScheduleIResult } from "../1118-schedule-i/results.js";
import { resolve1118ScheduleJInfo } from "../1118-schedule-j/resolveInfo.js";
import { scheduleKPartOf, type ScheduleKPart } from "../1118-schedule-k/links.js";
import { form1118BoycottGuards } from "../5713-schedule-c/family.js";

type Linked = number | undefined | Unsupported;

/* What one copy takes from the schedules; an absent entry keeps the stated answer. */
export interface CategoryLinks {
  /* Schedule G, line B: Schedule I, Part II, line 4. */
  oilAndGasReduction?: { value: Linked };
  /* Schedule G, line C: Schedule C (Form 5713), line 2b (specific attribution boycott guard). */
  boycottReduction?: { value: Linked };
  /* Part II line 5's two parts: Schedule K, line 3, column (xiv), and Schedule I, Part III, line 3. */
  scheduleK: ScheduleKPart;
  scheduleICarryover?: { value: Linked };
  /* Part II line 5 waits for Schedule K's answers while the taxes already exceed the limitation. */
  carryoverWaits?: boolean;
  /* Part II line 7: Schedule J, Part I, line 11. */
  scheduleJIncome?: { value: Linked };
}

export interface Form1118Links {
  byCategory: ReadonlyMap<string, CategoryLinks>;
  /* The answers a schedule waits for: Form 1118 waits for them too. */
  waiting: string[];
  /* Part III summary gap (e.g., Schedule C (Form 5713) boycott factor reduction on line 9). */
  summaryGap?: string;
}

const SCHEDULE_I_GAP = (line: string, schedule: string, gap: string) =>
  `${line} takes Schedule I (Form 1118), ${schedule}, which the engine cannot compute: ${gap}`;
const SCHEDULE_J_GAP = (gap: string) =>
  `Schedule B, Part II, line 7 takes Schedule J (Form 1118), Part I, line 11 (irs-1118-face-2025::sec::face-part-ii::b01), which the engine cannot compute: ${gap}`;

/*
 * Schedule I's two results for one category, when it has a copy for it.
 * Line B: "Enter here and on Schedule G, line B, of the corresponding Form
 * 1118" (irs-1118-schi-form-2025::sec::face-part-ii::b01). A line 4 of 0
 * reduces nothing, so line B stays blank (QUESTIONS.md, item 18). Line 5:
 * Part III line 3, "include on Schedule B, Part II, line 5"
 * (irs-1118-schi-form-2025::sec::face-part-iii::b01).
 */
function scheduleIParts(result: ScheduleIResult | undefined) {
  if (result === undefined) return {};
  if (result.gap !== undefined) {
    return {
      oilAndGasReduction: {
        value: unsupported(SCHEDULE_I_GAP("Schedule G, line B", "Part II, line 4", result.gap)),
      },
      scheduleICarryover: {
        value: unsupported(
          SCHEDULE_I_GAP("Schedule B, Part II, line 5", "Part III, line 3", result.gap),
        ),
      },
    };
  }
  const reduction = result.foreignOilAndGasReduction;
  return {
    oilAndGasReduction: { value: reduction !== undefined && reduction > 0 ? reduction : undefined },
    scheduleICarryover: { value: result.carryoverUsed },
  };
}

/*
 * Line 7: "Enter the amount from the applicable column of Schedule J, Part I,
 * line 11 (see instructions). If Schedule J is not required to be completed,
 * enter the result from the 'Totals' line of column 17 of the applicable
 * Schedule A" (irs-1118-face-2025::sec::face-part-ii::b01). Schedule J is
 * required when it files (its resolver); then every category takes its column.
 */
function scheduleJParts(inputs: ResolverInputs) {
  const info = resolve1118ScheduleJInfo(inputs);
  const files = info.mustFile?.["form-1118-schedule-j"]?.value === true;
  const waiting = files ? (info.missingInputs?.["form-1118-schedule-j"] ?? []) : [];
  const figures = info.form1118ScheduleJ;
  const incomeOf = (key: string): { value: Linked } | undefined => {
    if (!files || figures === undefined) return undefined;
    if (figures.gap !== undefined) return { value: unsupported(SCHEDULE_J_GAP(figures.gap)) };
    return { value: figures.numerators[key] };
  };
  return { waiting, incomeOf };
}

/* Every link of every category, and the answers the schedules wait for. */
export function form1118Links(
  inputs: ResolverInputs,
  categories: readonly Form1118CategoryFact[],
): Form1118Links {
  const iInfo = resolve1118ScheduleIInfo(inputs);
  const iFiles = iInfo.mustFile?.["form-1118-schedule-i"]?.value === true;
  const iResults = scheduleIResultsOf(iInfo);
  const scheduleJ = scheduleJParts(inputs);
  const boycott = form1118BoycottGuards(inputs);
  const byCategory = new Map<string, CategoryLinks>();
  const kWaiting: string[] = [];
  for (const category of categories) {
    const scheduleK = scheduleKPartOf(inputs.facts, inputs.decisionByKey, category);
    if (scheduleK.kind === "waits") kWaiting.push(scheduleK.key);
    const scheduleJIncome = scheduleJ.incomeOf(category.key);
    byCategory.set(category.key, {
      ...scheduleIParts(iResults.get(category.key)),
      ...(boycott.scheduleGLineC && { boycottReduction: { value: boycott.scheduleGLineC } }),
      scheduleK,
      ...(scheduleJIncome && { scheduleJIncome }),
    });
  }
  const iWaiting = iFiles ? (iInfo.missingInputs?.["form-1118-schedule-i"] ?? []) : [];
  return {
    byCategory,
    waiting: [...new Set([...iWaiting, ...scheduleJ.waiting, ...kWaiting])],
    summaryGap: boycott.partIIILine9?.reason,
  };
}
