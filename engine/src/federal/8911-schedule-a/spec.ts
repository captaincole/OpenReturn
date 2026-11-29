/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8911ScheduleAInfo } from "./resolveInfo.js";

export const form8911ScheduleASpec = makeFormSpec({
  formId: "form-8911-schedule-a",
  shortId: "8911-schedule-a",
  displayName: "Schedule A (Form 8911)",
  relativeDir: "federal/8911-schedule-a",
  register,
  resolveInfo: resolve8911ScheduleAInfo,
  // One Schedule A for each item of refueling property (8911-schedule-a/properties.ts).
  copies: {
    count: (info) => info?.refuelingSchedulesA?.length ?? 1,
    select: (info, index) => info && { ...info, form8911ScheduleACopyIndex: index },
  },
});
