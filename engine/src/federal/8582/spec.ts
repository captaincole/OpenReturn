/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8582Info } from "./resolveInfo.js";

export const form8582Spec = makeFormSpec({
  formId: "form-8582",
  shortId: "8582",
  displayName: "Form 8582",
  relativeDir: "federal/8582",
  register,
  resolveInfo: resolve8582Info,
});
