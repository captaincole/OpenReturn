/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8992ScheduleAInfo } from "./resolveInfo.js";

export const form8992ScheduleASpec = makeFormSpec({
  formId: "form-8992-schedule-a",
  shortId: "8992-schedule-a",
  displayName: "Schedule A (Form 8992)",
  relativeDir: "federal/8992-schedule-a",
  register,
  resolveInfo: resolve8992ScheduleAInfo,
  /*
   * "If you need to list more CFCs than fit on one Schedule A (Form 8992),
   * attach Schedule A—Continuation Sheet(s)" (irs-8992-inst-2025::sec::schedule-a::b02):
   * page 1 prints once with the first continuation sheet, and each later copy
   * adds a continuation sheet (page 2) with ten more CFCs (resolveInfo.ts).
   */
  copies: {
    count: (info) => info?.form8992ScheduleA?.copies ?? info?.form8992ScheduleAWaiting?.copies ?? 1,
    select: (info, index) => info && { ...info, form8992ScheduleACopyIndex: index },
    laterCopyPages: [1],
  },
});
