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
  // "Complete a separate Schedule M for each FDE or FB" (irs-8858-schm-face-2025::sec::face-page-1::b02): one copy per entity (copies.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8858ScheduleMCopies?.length ?? 1),
    select: (info, index) => info && { ...info, form8858ScheduleMCopyIndex: index },
  },
});
