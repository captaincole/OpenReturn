/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleIInfo } from "./resolveInfo.js";

export const form1118ScheduleISpec = makeFormSpec({
  formId: "form-1118-schedule-i",
  shortId: "1118-schedule-i",
  displayName: "Schedule I (Form 1118)",
  relativeDir: "federal/1118-schedule-i",
  register,
  resolveInfo: resolve1118ScheduleIInfo,
  /*
   * "Use a separate Schedule I (Form 1118) for each applicable category of
   * income" (irs-1118-schi-form-2025::sec::face-header::b01): one copy for
   * each Schedule I fact, in the order recorded. Every copy prints both pages.
   */
  copies: {
    count: (info) => Math.max(1, info?.form1118ScheduleI?.length ?? 1),
    select: (info, index) => info && { ...info, form1118ScheduleICopyIndex: index },
  },
});
