/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1065ScheduleDInfo } from "./resolveInfo.js";

export const form1065ScheduleDSpec = makeFormSpec({
  formId: "form-1065-schedule-d",
  shortId: "1065-schedule-d",
  displayName: "Schedule D (Form 1065)",
  relativeDir: "federal/1065-schedule-d",
  register,
  resolveInfo: resolve1065ScheduleDInfo,
  // One Schedule D (Form 1065) for each partnership whose totals are stated.
  copies: {
    count: (info) => Math.max(1, info?.form1065ScheduleDCopies?.length ?? 0),
    select: (info, index) => info && { ...info, form1065ScheduleDCopyIndex: index },
  },
});
