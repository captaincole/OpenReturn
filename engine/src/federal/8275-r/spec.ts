/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8275RInfo } from "./resolveInfo.js";

export const form8275RSpec = makeFormSpec({
  formId: "form-8275-r",
  shortId: "8275-r",
  displayName: "Form 8275-R",
  relativeDir: "federal/8275-r",
  register,
  resolveInfo: resolve8275RInfo,
  // One Form 8275-R for each regulation disclosure (federal/8275-r/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8275RDisclosures?.length ?? 1),
    select: (info, index) => info && { ...info, form8275RCopyIndex: index },
  },
});
