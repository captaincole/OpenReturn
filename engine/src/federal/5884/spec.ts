/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5884Info } from "./resolveInfo.js";

export const form5884Spec = makeFormSpec({
  formId: "form-5884",
  shortId: "5884",
  displayName: "Form 5884",
  relativeDir: "federal/5884",
  register,
  resolveInfo: resolve5884Info,
});
