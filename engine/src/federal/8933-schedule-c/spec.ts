/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleCInfo } from "./resolveInfo.js";

export const form8933ScheduleCSpec = makeFormSpec({
  formId: "form-8933-schedule-c",
  shortId: "8933-schedule-c",
  displayName: "Schedule C (Form 8933)",
  relativeDir: "federal/8933-schedule-c",
  register,
  resolveInfo: resolve8933ScheduleCInfo,
  // One for each EOR project the taxpayer operates (8933-schedule-c/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleCCopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleCCopyIndex: index },
  },
});
