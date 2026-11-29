/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2120Info } from "./resolveInfo.js";

export const form2120Spec = makeFormSpec({
  formId: "form-2120",
  shortId: "2120",
  displayName: "Form 2120",
  relativeDir: "federal/2120",
  register,
  resolveInfo: resolve2120Info,
  // One Form 2120 per relative claimed under a multiple support agreement; more than four persons take a second.
  copies: {
    count: (info) => Math.max(1, info?.form2120Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form2120CopyIndex: index },
  },
});
