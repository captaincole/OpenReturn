/*
 * Form 1040 line 9 and Schedule O (Form 8865). The gain Part I column (g)
 * recognizes under section 721(b), section 904(f)(3) or 26 CFR 1.721(c)-2 is
 * reported on the Form 4797 or Form 8949 fact the transfer names
 * (8865/ownership.ts saleLinkWaitsOn). While a transfer names none, or names a
 * sale that is not recorded, Schedule O lists the key as a missing input and
 * line 9 waits. A foreign loss the engine cannot allocate leaves column (g)
 * unknown, and line 9 is that gap.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form8865ScheduleOFilingInfo } from "./filingInfo.js";

export const scheduleORecognizedGainGap = (
  info: Form8865ScheduleOFilingInfo,
): Unsupported | undefined =>
  info.form8865ScheduleOIncomeGap === undefined
    ? undefined
    : unsupported(info.form8865ScheduleOIncomeGap);

export const scheduleOGainWaits = (info: Form8865ScheduleOFilingInfo): boolean =>
  info.form8865ScheduleOGainWaits === true;
