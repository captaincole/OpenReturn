/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleLepInfo } from "./resolveInfo.js";

export const scheduleLepSpec = makeFormSpec({
  formId: "schedule-lep",
  shortId: "schedule-lep",
  displayName: "Schedule LEP (Form 1040)",
  relativeDir: "federal/schedule-lep",
  register,
  resolveInfo: resolveScheduleLepInfo,
  // One Schedule LEP for each person who asks (federal/schedule-lep/filingInfo.ts).
  copies: {
    count: (info) => info?.scheduleLepRequests?.length ?? 1,
    select: (info, index) => info && { ...info, scheduleLepCopyIndex: index },
  },
});
