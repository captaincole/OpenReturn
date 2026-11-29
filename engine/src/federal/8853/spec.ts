/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8853Info } from "./resolveInfo.js";

export const form8853Spec = makeFormSpec({
  formId: "form-8853",
  shortId: "8853",
  displayName: "Form 8853",
  relativeDir: "federal/8853",
  register,
  resolveInfo: resolve8853Info,
});
