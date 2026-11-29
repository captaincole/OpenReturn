/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleEInfo } from "./resolveInfo.js";

export const form8933ScheduleESpec = makeFormSpec({
  formId: "form-8933-schedule-e",
  shortId: "8933-schedule-e",
  displayName: "Schedule E (Form 8933)",
  relativeDir: "federal/8933-schedule-e",
  register,
  resolveInfo: resolve8933ScheduleEInfo,
  // One for each election made or received (8933-schedule-e/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleECopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleECopyIndex: index },
  },
});
