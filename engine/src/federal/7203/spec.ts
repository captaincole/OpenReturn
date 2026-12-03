/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7203Info } from "./resolveInfo.js";

export const form7203Spec = makeFormSpec({
  formId: "form-7203",
  shortId: "7203",
  displayName: "Form 7203",
  relativeDir: "federal/7203",
  register,
  resolveInfo: resolve7203Info,
  /*
   * One copy for each S corporation K-1 that files it (irs-7203-inst-2025::sec::who-must-file::b01),
   * and one more for a disposal of part of the stock (::line-13::b01).
   */
  copies: {
    count: (info) => info?.form7203Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form7203CopyIndex: index },
  },
});
