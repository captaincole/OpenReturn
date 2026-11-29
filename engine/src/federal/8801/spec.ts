/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8801Info } from "./resolveInfo.js";

export const form8801Spec = makeFormSpec({
  formId: "form-8801",
  shortId: "8801",
  displayName: "Form 8801",
  relativeDir: "federal/8801",
  register,
  resolveInfo: resolve8801Info,
});
