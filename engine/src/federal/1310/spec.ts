/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1310Info } from "./resolveInfo.js";
import { form1310LinesVerdict } from "./whoFilesByLines.js";

export const form1310Spec = makeFormSpec({
  formId: "form-1310",
  shortId: "1310",
  displayName: "Form 1310",
  relativeDir: "federal/1310",
  register,
  resolveInfo: resolve1310Info,
  // One Form 1310 for each decedent whose refund is claimed (federal/1310/resolveInfo.ts).
  copies: {
    count: (info) => info?.form1310Copies?.length ?? 1,
    select: (info, index) => info && { ...info, form1310CopyIndex: index },
  },
  // Line C files only with a refund on Form 1040 line 35a (whoFilesByLines.ts).
  filesWhenItsLines: form1310LinesVerdict,
});
