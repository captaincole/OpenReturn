/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { scheduleD1CopyCount } from "./copies.js";
import { resolveScheduleD1Info } from "./resolveInfo.js";

export const scheduleD1Spec = makeFormSpec({
  formId: "schedule-d-1",
  shortId: "schedule-d-1",
  displayName: "Schedule D-1",
  relativeDir: "state/ca/schedule-d-1",
  register,
  resolveInfo: resolveScheduleD1Info,
  // More properties than a part holds: "use additional forms" (schedule-d-1/copies.ts).
  copies: {
    count: (info) => scheduleD1CopyCount(info?.scheduleD1),
    select: (info, index) => info && { ...info, scheduleD1CopyIndex: index },
  },
});
