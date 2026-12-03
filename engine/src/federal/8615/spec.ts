/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8615Info } from "./resolveInfo.js";
import { form8615LinesVerdict } from "./whoFilesByLines.js";

export const form8615Spec = makeFormSpec({
  formId: "form-8615",
  shortId: "8615",
  displayName: "Form 8615",
  relativeDir: "federal/8615",
  register,
  resolveInfo: resolve8615Info,
  // Who must file, condition 1: line 1 more than $2,700 (whoFilesByLines.ts).
  filesWhenItsLines: form8615LinesVerdict,
});
