/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { scheduleOAttachments } from "./requiredAttachments.js";
import { resolve5471ScheduleOInfo } from "./resolveInfo.js";

export const form5471ScheduleOSpec = makeFormSpec({
  formId: "form-5471-schedule-o",
  shortId: "5471-schedule-o",
  displayName: "Schedule O (Form 5471)",
  relativeDir: "federal/5471-schedule-o",
  register,
  resolveInfo: resolve5471ScheduleOInfo,
  attachments: scheduleOAttachments,
  // One Schedule O for each corporation whose Form 5471 completes Part I or Part II (copies.ts), both pages each.
  copies: {
    count: (info) => info?.form5471ScheduleO?.copies.length ?? 1,
    select: (info, index) => info && { ...info, form5471ScheduleOCopyIndex: index },
  },
});
