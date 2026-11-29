/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8993Info } from "./resolveInfo.js";

export const form8993Spec = makeFormSpec({
  formId: "form-8993",
  shortId: "8993",
  displayName: "Form 8993",
  relativeDir: "federal/8993",
  register,
  resolveInfo: resolve8993Info,
});
