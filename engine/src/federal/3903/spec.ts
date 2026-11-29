/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3903Info } from "./resolveInfo.js";

export const form3903Spec = makeFormSpec({
  formId: "form-3903",
  shortId: "3903",
  displayName: "Form 3903",
  relativeDir: "federal/3903",
  register,
  resolveInfo: resolve3903Info,
});
