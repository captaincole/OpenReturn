/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4972Info } from "./resolveInfo.js";

export const form4972Spec = makeFormSpec({
  formId: "form-4972",
  shortId: "4972",
  displayName: "Form 4972",
  relativeDir: "federal/4972",
  register,
  resolveInfo: resolve4972Info,
});
