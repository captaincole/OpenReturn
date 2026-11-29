/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8864Info } from "./resolveInfo.js";

export const form8864Spec = makeFormSpec({
  formId: "form-8864",
  shortId: "8864",
  displayName: "Form 8864",
  relativeDir: "federal/8864",
  register,
  resolveInfo: resolve8864Info,
});
