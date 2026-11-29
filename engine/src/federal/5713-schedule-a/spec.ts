/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713ScheduleAInfo } from "./resolveInfo.js";

export const form5713ScheduleASpec = makeFormSpec({
  formId: "form-5713-schedule-a",
  shortId: "5713-schedule-a",
  displayName: "Schedule A (Form 5713)",
  relativeDir: "federal/5713-schedule-a",
  register,
  resolveInfo: resolve5713ScheduleAInfo,
  // "If you are involved in more than one boycott, use a separate Schedule A for each boycott" (irs-5713-scha-form-2025::sec::face-page-1::b01): one copy per schedule.
  copies: {
    count: (info) => Math.max(1, info?.form5713ScheduleACopies?.length ?? 0),
    select: (info, index) => info && { ...info, form5713ScheduleACopyIndex: index },
  },
});
