import type { CaApportioningBusinessFactValue, CaStatedAmountLine } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ScheduleRFigures } from "./lines.js";

/* One apportioning business on the return: one Schedule R. */
export interface ScheduleRCaBusiness {
  factKey: string;
  value: CaApportioningBusinessFactValue;
  /* Undefined while an amount the schedule needs is not stated (the fact is in missingInputs). */
  figures?: ScheduleRFigures;
  /* Schedule R-2 has every answer it asks for. */
  questionnaireComplete: boolean;
}

/*
 * How Schedule R (California) line 18b feeds or guards Schedule CA (540NR)
 * Part II, Section B, line 3 (b3) or line 5 (b5) column E:
 * - amount: every item on the line is covered by Schedule R (nonresident all
 *   year, line 3, every Schedule C has a Schedule R): transfers line 18b and
 *   reconciles against any stated amount.
 * - waits: a Schedule R targeting the line is incomplete (missing amounts or
 *   an unknown Schedule C id).
 * - gap: a Schedule R targeting the line has an unsupported factor/line 18b
 *   gap, or the line holds other items/resident-period income so column E
 *   cannot be verified against Schedule R line 18b.
 */
export type ScheduleRCaColumnELine =
  | { kind: "amount"; value: number; hasFirstCopy: boolean }
  | { kind: "waits"; hasFirstCopy: boolean }
  | { kind: "gap"; reason: string; hasFirstCopy: boolean };

export interface ScheduleRCaFilingInfo extends BaseFilingInfo {
  /* The apportioning businesses, in the order recorded (facts/kinds/caApportioningBusiness.ts). */
  scheduleRCaBusinesses?: ScheduleRCaBusiness[];
  /* The copy being printed: one Schedule R for each business (spec.ts). Absent: the first. */
  scheduleRCaCopyIndex?: number;
  /*
   * Schedule CA (540NR) lines 3 and 5 column E states from Schedule R line 18b
   * (decision schedule-r-ca-3).
   */
  scheduleRCaColumnE?: Partial<Record<CaStatedAmountLine, ScheduleRCaColumnELine>>;
}
