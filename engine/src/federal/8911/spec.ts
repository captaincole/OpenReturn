/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8911Info } from "./resolveInfo.js";

export const form8911Spec = makeFormSpec({
  formId: "form-8911",
  shortId: "8911",
  displayName: "Form 8911",
  relativeDir: "federal/8911",
  register,
  resolveInfo: resolve8911Info,
});
