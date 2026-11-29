/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8838PInfo } from "./resolveInfo.js";

export const form8838PSpec = makeFormSpec({
  formId: "form-8838-p",
  shortId: "8838-p",
  displayName: "Form 8838-P",
  relativeDir: "federal/8838-p",
  register,
  resolveInfo: resolve8838PInfo,
  // One Form 8838-P for each section 721(c) contribution that files this year (filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8838PCopies?.length ?? 1),
    select: (info, index) => info && { ...info, form8838PCopyIndex: index },
  },
});
