/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleDInfo } from "./resolveInfo.js";

export const form8933ScheduleDSpec = makeFormSpec({
  formId: "form-8933-schedule-d",
  shortId: "8933-schedule-d",
  displayName: "Schedule D (Form 8933)",
  relativeDir: "federal/8933-schedule-d",
  register,
  resolveInfo: resolve8933ScheduleDInfo,
  // One for each supplier of each recapture event (8933-schedule-d/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleDCopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleDCopyIndex: index },
  },
});
