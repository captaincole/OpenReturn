/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8941Info } from "./resolveInfo.js";

export const form8941Spec = makeFormSpec({
  formId: "form-8941",
  shortId: "8941",
  displayName: "Form 8941",
  relativeDir: "federal/8941",
  register,
  resolveInfo: resolve8941Info,
  /*
   * Two spouses filing jointly with separate businesses meeting Treas. Reg.
   * section 1.414(c)-4(b)(5)(ii) each file a separate Form 8941
   * (irs-8941-inst-2025::sec::eligible-small-employers::b04).
   */
  copies: {
    count: (info) => Math.max(1, info?.form8941Copies?.length ?? 1),
    select: (info, index) => info && { ...info, form8941CopyIndex: index },
  },
});
