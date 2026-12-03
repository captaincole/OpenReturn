/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6251Info } from "./resolveInfo.js";
import { form6251LinesVerdict } from "./whoFilesByLines.js";

export const form6251Spec = makeFormSpec({
  formId: "form-6251",
  shortId: "6251",
  displayName: "Form 6251",
  relativeDir: "federal/6251",
  register,
  resolveInfo: resolve6251Info,
  // Who must file, statements 1 and 4: line 7 more than line 10 (whoFilesByLines.ts).
  filesWhenItsLines: form6251LinesVerdict,
});
