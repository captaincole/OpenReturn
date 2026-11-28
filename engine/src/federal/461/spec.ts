/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve461Info } from "./resolveInfo.js";

export const form461Spec = makeFormSpec({
  formId: "form-461",
  shortId: "461",
  displayName: "Form 461",
  relativeDir: "federal/461",
  register,
  resolveInfo: resolve461Info,
});
