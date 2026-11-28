/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleFInfo } from "./resolveInfo.js";

export const form8933ScheduleFSpec = makeFormSpec({
  formId: "form-8933-schedule-f",
  shortId: "8933-schedule-f",
  displayName: "Schedule F (Form 8933)",
  relativeDir: "federal/8933-schedule-f",
  register,
  resolveInfo: resolve8933ScheduleFInfo,
  // One for each supplier of each utilization facility (8933-schedule-f/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleFCopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleFCopyIndex: index },
  },
});
