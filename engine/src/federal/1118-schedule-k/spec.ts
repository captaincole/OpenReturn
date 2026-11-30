/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleKInfo } from "./resolveInfo.js";

export const form1118ScheduleKSpec = makeFormSpec({
  formId: "form-1118-schedule-k",
  shortId: "1118-schedule-k",
  displayName: "Schedule K (Form 1118)",
  relativeDir: "federal/1118-schedule-k",
  register,
  resolveInfo: resolve1118ScheduleKInfo,
  /*
   * "Use a separate Schedule K (Form 1118) for each category of income"
   * (irs-1118-schk-face-2025::sec::face-page-1::b01), "With respect to each
   * separate category of income" (irs-1118-schk-inst-2025::sec::who-must-file::b01):
   * one copy for each category that prints one (resolveInfo.ts), in the
   * order of Form 1118's copies. Each copy prints both pages.
   */
  copies: {
    count: (info) => Math.max(1, info?.form1118ScheduleK?.copies.length ?? 1),
    select: (info, index) => info && { ...info, form1118ScheduleKCopyIndex: index },
  },
});
