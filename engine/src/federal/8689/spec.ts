/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8689Info } from "./resolveInfo.js";

export const form8689Spec = makeFormSpec({
  formId: "form-8689",
  shortId: "8689",
  displayName: "Form 8689",
  relativeDir: "federal/8689",
  register,
  resolveInfo: resolve8689Info,
});
