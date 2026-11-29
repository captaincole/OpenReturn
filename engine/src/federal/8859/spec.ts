/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8859Info } from "./resolveInfo.js";

export const form8859Spec = makeFormSpec({
  formId: "form-8859",
  shortId: "8859",
  displayName: "Form 8859",
  relativeDir: "federal/8859",
  register,
  resolveInfo: resolve8859Info,
});
