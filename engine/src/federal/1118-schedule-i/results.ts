/*
 * The two results Form 1118 takes from Schedule I, by category (QUESTIONS.md,
 * "Links to join"). Form 1118's resolver reads only its inputs, so the
 * results are figured from the same inputs. A category with no Schedule I,
 * or a return where Schedule I does not file, has no entry.
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleIFilingInfo } from "./filingInfo.js";
import { resolve1118ScheduleIInfo } from "./resolveInfo.js";

export interface ScheduleIResult {
  /* Part II line 4: "Enter here and on Schedule G, line B, of the corresponding Form 1118" (irs-1118-schi-form-2025::sec::face-part-ii::b01). */
  foreignOilAndGasReduction: number | undefined;
  /*
   * Part III line 3: "include on Schedule B, Part II, line 5"
   * (irs-1118-schi-form-2025::sec::face-part-iii::b01), added to Schedule K
   * (Form 1118), line 3, column (xiv) (irs-1118-inst-2025::sec::line-5::b01).
   * Blank when Part III line 1 is 0 or there is no carryover.
   */
  carryoverUsed: number | undefined;
  /* Why the copy is unsupported: then both results are too. */
  gap?: string;
}

/*
 * Each category's results, keyed by its Form 1118 category fact
 * (corporate_ftc.category.<slug>). Empty while an answer the schedule needs
 * is missing (the schedule's missingInputs name it).
 */
export function form1118ScheduleIResults(
  inputs: ResolverInputs,
): ReadonlyMap<string, ScheduleIResult> {
  return scheduleIResultsOf(resolve1118ScheduleIInfo(inputs));
}

/* The same results from the schedule's filing info, for a reader that also needs its missing inputs. */
export function scheduleIResultsOf(
  info: Form1118ScheduleIFilingInfo,
): ReadonlyMap<string, ScheduleIResult> {
  if (info.mustFile?.["form-1118-schedule-i"]?.value !== true) return new Map();
  return new Map(
    (info.form1118ScheduleI ?? []).map((copy) => [
      copy.categoryKey,
      {
        foreignOilAndGasReduction: copy.reduction,
        carryoverUsed: copy.carryoverUsed,
        ...(copy.gap === undefined ? {} : { gap: copy.gap }),
      },
    ]),
  );
}
