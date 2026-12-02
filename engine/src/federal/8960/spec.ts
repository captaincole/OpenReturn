/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8960Info } from "./resolveInfo.js";

export const form8960Spec = makeFormSpec({
  formId: "form-8960",
  shortId: "8960",
  displayName: "Form 8960",
  relativeDir: "federal/8960",
  register,
  resolveInfo: resolve8960Info,
});
