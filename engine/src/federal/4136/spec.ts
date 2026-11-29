/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4136Info } from "./resolveInfo.js";

export const form4136Spec = makeFormSpec({
  formId: "form-4136",
  shortId: "4136",
  displayName: "Form 4136",
  relativeDir: "federal/4136",
  register,
  resolveInfo: resolve4136Info,
});
