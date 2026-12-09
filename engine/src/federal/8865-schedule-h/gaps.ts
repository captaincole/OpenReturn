/*
 * Form 1040 line 9 guard for Schedule H (Form 8865): when Part I or Part V
 * recognizes positive section 721(c) gain without a linked Form 4797 or
 * Form 8949 sale fact, line 9 is unsupported so the gain is never silently
 * omitted from taxable income (26 CFR 1.721(c)-4(c)(1), 1.721(c)-5(e)).
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";

export const scheduleHRecognizedGainGap = (
  info: Form8865ScheduleHFilingInfo,
): Unsupported | undefined =>
  info.form8865ScheduleHIncomeGap === undefined
    ? undefined
    : unsupported(info.form8865ScheduleHIncomeGap);
