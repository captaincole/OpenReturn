/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6765Info } from "./resolveInfo.js";

export const form6765Spec = makeFormSpec({
  formId: "form-6765",
  shortId: "6765",
  displayName: "Form 6765",
  relativeDir: "federal/6765",
  register,
  resolveInfo: resolve6765Info,
});
