/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8883Info } from "./resolveInfo.js";

export const form8883Spec = makeFormSpec({
  formId: "form-8883",
  shortId: "8883",
  displayName: "Form 8883",
  relativeDir: "federal/8883",
  register,
  resolveInfo: resolve8883Info,
});
