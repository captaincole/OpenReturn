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

export interface ScheduleRCaFilingInfo extends BaseFilingInfo {
  /* The apportioning businesses, in the order recorded (facts/kinds/caApportioningBusiness.ts). */
  scheduleRCaBusinesses?: ScheduleRCaBusiness[];
  /* The copy being printed: one Schedule R for each business (spec.ts). Absent: the first. */
  scheduleRCaCopyIndex?: number;
  /*
   * Schedule CA (540NR) column E lines that must equal the total of their
   * Schedules R' line 18b (decision schedule-r-ca-3): the line and that total.
   */
  scheduleRCaColumnE?: Partial<Record<CaStatedAmountLine, number>>;
}
