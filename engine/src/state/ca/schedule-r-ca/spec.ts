/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleRCaInfo } from "./resolveInfo.js";

export const scheduleRCaSpec = makeFormSpec({
  formId: "schedule-r-ca",
  shortId: "schedule-r-ca",
  displayName: "Schedule R (California)",
  relativeDir: "state/ca/schedule-r-ca",
  register,
  resolveInfo: resolveScheduleRCaInfo,
  /*
   * One Schedule R for each apportioning business: "the business income from
   * each trade or business must be separately apportioned ... Attach a
   * supplemental Schedule R for each separate business"
   * (ca-100-sched-r-inst-2025::sec::k-income-loss-from-a-separate-trade-or-business::b01).
   */
  copies: {
    count: (info) => info?.scheduleRCaBusinesses?.length ?? 0,
    select: (info, index) => info && { ...info, scheduleRCaCopyIndex: index },
  },
});
