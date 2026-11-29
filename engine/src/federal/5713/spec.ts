/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5713Info } from "./resolveInfo.js";

export const form5713Spec = makeFormSpec({
  formId: "form-5713",
  shortId: "5713",
  displayName: "Form 5713",
  relativeDir: "federal/5713",
  register,
  resolveInfo: resolve5713Info,
});
