/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8925Info } from "./resolveInfo.js";

export const form8925Spec = makeFormSpec({
  formId: "form-8925",
  shortId: "8925",
  displayName: "Form 8925",
  relativeDir: "federal/8925",
  register,
  resolveInfo: resolve8925Info,
  /*
   * One copy for each policyholder on the return (federal/8925/resolveInfo.ts):
   * the form reports "the number of employees the policyholder had"
   * (irs-8925-form-2025::sec::face-page-1::b01). The instructions are page 2.
   */
  copies: {
    count: (info) => info?.form8925Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form8925CopyIndex: index },
    laterCopyPages: [0],
  },
});
