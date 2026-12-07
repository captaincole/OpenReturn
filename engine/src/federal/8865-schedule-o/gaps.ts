/*
 * Form 1040 line 9 guard for Schedule O (Form 8865): when Part I column (g)
 * recognizes positive taxable gain under IRC §§ 721(b), 904(f)(3), or 26 CFR
 * § 1.721(c)-2 without a linked Form 4797 or Form 8949 sale fact, line 9 is
 * unsupported so the gain is never silently omitted from taxable income.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form8865ScheduleOFilingInfo } from "./filingInfo.js";

export const scheduleORecognizedGainGap = (
  info: Form8865ScheduleOFilingInfo,
): Unsupported | undefined =>
  info.form8865ScheduleOIncomeGap === undefined
    ? undefined
    : unsupported(info.form8865ScheduleOIncomeGap);
