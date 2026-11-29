/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8858ScheduleMInfo } from "./resolveInfo.js";

export const form8858ScheduleMSpec = makeFormSpec({
  formId: "form-8858-schedule-m",
  shortId: "8858-schedule-m",
  displayName: "Schedule M (Form 8858)",
  relativeDir: "federal/8858-schedule-m",
  register,
  resolveInfo: resolve8858ScheduleMInfo,
  // "A Schedule M (Form 8858) must be filed with each Form 8858" (irs-8858-inst-2025::sec::schedule-m-form::b01): one copy per Form 8858 that needs it (copies.ts, decision 8858-schedule-m-1).
  copies: {
    count: (info) => Math.max(1, info?.form8858ScheduleMCopies?.length ?? 1),
    select: (info, index) => info && { ...info, form8858ScheduleMCopyIndex: index },
  },
});
