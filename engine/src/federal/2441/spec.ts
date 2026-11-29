/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2441Info } from "./resolveInfo.js";

export const form2441Spec = makeFormSpec({
  formId: "form-2441",
  shortId: "2441",
  displayName: "Form 2441",
  relativeDir: "federal/2441",
  register,
  resolveInfo: resolve2441Info,
});
