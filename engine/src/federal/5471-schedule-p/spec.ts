/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471SchedulePInfo } from "./resolveInfo.js";

export const form5471SchedulePSpec = makeFormSpec({
  formId: "form-5471-schedule-p",
  shortId: "5471-schedule-p",
  displayName: "Schedule P (Form 5471)",
  relativeDir: "federal/5471-schedule-p",
  register,
  resolveInfo: resolve5471SchedulePInfo,
  // One Schedule P per separate category of each corporation, and a TOTAL one (federal/5471-schedule-p/copies.ts).
  copies: {
    count: (info) => info?.form5471ScheduleP?.copies.length ?? 1,
    select: (info, index) => info && { ...info, form5471SchedulePCopyIndex: index },
  },
});
