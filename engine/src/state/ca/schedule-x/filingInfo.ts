import type { CaAmendedReturnFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

export interface ScheduleXFilingInfo extends BaseFilingInfo {
  /* The original-return answers (facts/kinds/caAmendedReturn.ts); undefined while they wait. */
  caAmendedReturn?: CaAmendedReturnFactValue;
}
