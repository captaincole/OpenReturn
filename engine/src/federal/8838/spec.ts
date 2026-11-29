/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8838Info } from "./resolveInfo.js";

export const form8838Spec = makeFormSpec({
  formId: "form-8838",
  shortId: "8838",
  displayName: "Form 8838",
  relativeDir: "federal/8838",
  register,
  resolveInfo: resolve8838Info,
  // One Form 8838 for each gain recognition agreement (federal/8838/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8838Agreements?.length ?? 1),
    select: (info, index) => info && { ...info, form8838CopyIndex: index },
  },
});
