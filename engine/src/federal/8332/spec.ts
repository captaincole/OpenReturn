/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8332Info } from "./resolveInfo.js";

export const form8332Spec = makeFormSpec({
  formId: "form-8332",
  shortId: "8332",
  displayName: "Form 8332",
  relativeDir: "federal/8332",
  register,
  resolveInfo: resolve8332Info,
  // One Form 8332 for each child (irs-8332-form-2025::sec::form-8332-rev-december-2025::b01).
  copies: {
    count: (info) => Math.max(1, info?.form8332Copies?.length ?? 0),
    select: (info, index) => info && { ...info, form8332CopyIndex: index },
  },
});
