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
});
