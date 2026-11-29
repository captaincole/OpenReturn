/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8873Info } from "./resolveInfo.js";

export const form8873Spec = makeFormSpec({
  formId: "form-8873",
  shortId: "8873",
  displayName: "Form 8873",
  relativeDir: "federal/8873",
  register,
  resolveInfo: resolve8873Info,
  // One Form 8873 for each product line and method (irs-8873-inst-2025::sec::line-5c::b01): one copy per fact.
  copies: {
    count: (info) => Math.max(1, info?.form8873Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form8873CopyIndex: index },
  },
});
