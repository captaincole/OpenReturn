/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8825Info } from "./resolveInfo.js";

export const form8825Spec = makeFormSpec({
  formId: "form-8825",
  shortId: "8825",
  displayName: "Form 8825",
  relativeDir: "federal/8825",
  register,
  resolveInfo: resolve8825Info,
  /*
   * "Complete and attach as many additional pages needed to list all your rental
   * real estate properties" (irs-8825-inst-2025::sec::general-instructions::b01):
   * page 1 prints once, and each later copy adds a page 2 with four more properties.
   */
  copies: {
    count: (info) => info?.form8825?.pageTwoCount ?? 1,
    select: (info, index) => info && { ...info, form8825CopyIndex: index },
    laterCopyPages: [1],
  },
});
