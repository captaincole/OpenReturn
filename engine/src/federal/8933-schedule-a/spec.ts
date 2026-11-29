/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleAInfo } from "./resolveInfo.js";

export const form8933ScheduleASpec = makeFormSpec({
  formId: "form-8933-schedule-a",
  shortId: "8933-schedule-a",
  displayName: "Schedule A (Form 8933)",
  relativeDir: "federal/8933-schedule-a",
  register,
  resolveInfo: resolve8933ScheduleAInfo,
  // One for each supplier (8933-schedule-a/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleACopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleACopyIndex: index },
  },
});
