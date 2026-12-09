/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3596Info } from "./resolveInfo.js";
import { form3596LinesVerdict } from "./whoFilesByLines.js";

export const form3596Spec = makeFormSpec({
  formId: "form-3596",
  shortId: "3596",
  displayName: "FTB 3596",
  relativeDir: "state/ca/3596",
  register,
  resolveInfo: resolve3596Info,
  // Files with a positive CalEITC on FTB 3514 line 20 or line 22, a gap there (or Form 540NR line 85), or a wait with own answers (whoFilesByLines.ts).
  filesWhenItsLines: form3596LinesVerdict,
});
