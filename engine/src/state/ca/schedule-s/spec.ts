/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleSInfo } from "./resolveInfo.js";

export const scheduleSSpec = makeFormSpec({
  formId: "schedule-s",
  shortId: "schedule-s",
  displayName: "Schedule S",
  relativeDir: "state/ca/schedule-s",
  register,
  resolveInfo: resolveScheduleSInfo,
  /* "A separate Schedule S for each state" (ca-540-sched-s-inst-2025::sec::specific-line-instructions::b01). */
  copies: {
    count: (info) => info?.otherStateCredits?.length ?? 1,
    select: (info, index) => info && { ...info, scheduleSCopyIndex: index },
  },
});
