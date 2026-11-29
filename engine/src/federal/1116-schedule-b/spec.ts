/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1116ScheduleBInfo } from "./resolveInfo.js";

/* One Schedule B for each category of Form 1116 that files it, passive first (federal/1116-schedule-b/resolveInfo.ts). */
export const form1116ScheduleBSpec = makeFormSpec({
  formId: "form-1116-schedule-b",
  shortId: "1116-schedule-b",
  displayName: "Schedule B (Form 1116)",
  relativeDir: "federal/1116-schedule-b",
  register,
  resolveInfo: resolve1116ScheduleBInfo,
  copies: {
    count: (info) => Math.max(1, info?.form1116ScheduleB?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form1116ScheduleBCopyIndex: index },
  },
});
