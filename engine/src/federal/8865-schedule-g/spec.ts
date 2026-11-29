/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865ScheduleGInfo } from "./resolveInfo.js";

export const form8865ScheduleGSpec = makeFormSpec({
  formId: "form-8865-schedule-g",
  shortId: "8865-schedule-g",
  displayName: "Schedule G (Form 8865)",
  relativeDir: "federal/8865-schedule-g",
  register,
  resolveInfo: resolve8865ScheduleGInfo,
  // "A U.S. transferor should complete and file only one Schedule G for each partnership" (irs-8865-inst-2025::sec::part-i::b02).
  copies: {
    count: (info) => Math.max(1, info?.form8865ScheduleGCopies?.length ?? 0),
    select: (info, index) => info && { ...info, form8865ScheduleGCopyIndex: index },
  },
});
