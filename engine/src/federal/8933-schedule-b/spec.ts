/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8933ScheduleBInfo } from "./resolveInfo.js";

export const form8933ScheduleBSpec = makeFormSpec({
  formId: "form-8933-schedule-b",
  shortId: "8933-schedule-b",
  displayName: "Schedule B (Form 8933)",
  relativeDir: "federal/8933-schedule-b",
  register,
  resolveInfo: resolve8933ScheduleBInfo,
  // One for each disposal site the taxpayer operates (8933-schedule-b/copies.ts).
  copies: {
    count: (info) => info?.form8933ScheduleBCopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8933ScheduleBCopyIndex: index },
  },
});
