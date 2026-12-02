/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8889Info } from "./resolveInfo.js";

export const form8889Spec = makeFormSpec({
  formId: "form-8889",
  shortId: "8889",
  displayName: "Form 8889",
  relativeDir: "federal/8889",
  register,
  resolveInfo: resolve8889Info,
  /*
   * "If married filing jointly and both you and your spouse have HSAs, complete
   * a separate Form 8889 for each of you" (irs-8889-inst-2025::sec::specific-instructions::b01).
   */
  copies: {
    count: (info) => Math.max(1, info?.hsaHolders?.length ?? 1),
    select: (info, index) => info && { ...info, form8889CopyIndex: index },
  },
});
