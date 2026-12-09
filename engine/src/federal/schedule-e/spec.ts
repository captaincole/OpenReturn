/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { copyCountForProperties } from "./columns.js";
import { resolveScheduleEInfo } from "./resolveInfo.js";

export const scheduleESpec = makeFormSpec({
  formId: "schedule-e",
  shortId: "schedule-e",
  displayName: "Schedule E",
  relativeDir: "federal/schedule-e",
  register,
  resolveInfo: resolveScheduleEInfo,
  /*
   * "If you have more than three rental real estate or royalty properties,
   * complete and attach as many Schedules E as you need to list them. But
   * answer lines A and B and fill in lines 23a through 26 on only one
   * Schedule E" (irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b01).
   * Copy 0 holds properties 1–3, totals 23a–26 and Parts II–V; each later copy
   * appends page 1 (Part I) with the next three properties.
   */
  copies: {
    count: (info) => copyCountForProperties(info?.rentalProperties?.length ?? 0),
    select: (info, index) => info && { ...info, scheduleECopyIndex: index },
    laterCopyPages: [0],
  },
});
