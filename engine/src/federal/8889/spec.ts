/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8889Info } from "./resolveInfo.js";

export const form8889Spec = makeFormSpec({
  formId: "form-8889",
  shortId: "8889",
  displayName: "Form 8889",
  relativeDir: "federal/8889",
  register,
  resolveInfo: resolve8889Info,
});
