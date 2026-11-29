/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8978ScheduleAInfo } from "./resolveInfo.js";

export const form8978ScheduleASpec = makeFormSpec({
  formId: "form-8978-schedule-a",
  shortId: "8978-schedule-a",
  displayName: "Schedule A (Form 8978)",
  relativeDir: "federal/8978-schedule-a",
  register,
  resolveInfo: resolve8978ScheduleAInfo,
  /*
   * One schedule for each Form 8978, in the same order (the AAR form first,
   * four years to a form), and another when a part has more than seven lines
   * (federal/8978-schedule-a/pages.ts).
   */
  copies: {
    count: (info) => Math.max(1, info?.form8978ScheduleA?.pages.length ?? 1),
    select: (info, index) => info && { ...info, form8978ScheduleAPageIndex: index },
  },
});
