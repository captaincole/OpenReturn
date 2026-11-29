/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8815Info } from "./resolveInfo.js";

export const form8815Spec = makeFormSpec({
  formId: "form-8815",
  shortId: "8815",
  displayName: "Form 8815",
  relativeDir: "federal/8815",
  register,
  resolveInfo: resolve8815Info,
});
