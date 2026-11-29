/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8843Info } from "./resolveInfo.js";

export const form8843Spec = makeFormSpec({
  formId: "form-8843",
  shortId: "8843",
  displayName: "Form 8843",
  relativeDir: "federal/8843",
  register,
  resolveInfo: resolve8843Info,
});
