/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8880Info } from "./resolveInfo.js";
import { form8880LinesVerdict } from "./whoFilesByLines.js";

export const form8880Spec = makeFormSpec({
  formId: "form-8880",
  shortId: "8880",
  displayName: "Form 8880",
  relativeDir: "federal/8880",
  register,
  resolveInfo: resolve8880Info,
  filesWhenItsLines: form8880LinesVerdict,
});
