/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713ScheduleBInfo } from "./resolveInfo.js";

/* One Schedule B for each boycott, Israel first (irs-5713-schb-form-2025::sec::face-page-1::b01; lines.ts scheduleBCopies). */
export const form5713ScheduleBSpec = makeFormSpec({
  formId: "form-5713-schedule-b",
  shortId: "5713-schedule-b",
  displayName: "Schedule B (Form 5713)",
  relativeDir: "federal/5713-schedule-b",
  register,
  resolveInfo: resolve5713ScheduleBInfo,
  copies: {
    count: (info) => Math.max(1, info?.form5713ScheduleB?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form5713ScheduleBCopyIndex: index },
  },
});
