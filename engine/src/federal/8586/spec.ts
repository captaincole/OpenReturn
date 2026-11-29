/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8586Info } from "./resolveInfo.js";

export const form8586Spec = makeFormSpec({
  formId: "form-8586",
  shortId: "8586",
  displayName: "Form 8586",
  relativeDir: "federal/8586",
  register,
  resolveInfo: resolve8586Info,
});
