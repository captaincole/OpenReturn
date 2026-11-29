/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8854Info } from "./resolveInfo.js";

export const form8854Spec = makeFormSpec({
  formId: "form-8854",
  shortId: "8854",
  displayName: "Form 8854",
  relativeDir: "federal/8854",
  register,
  resolveInfo: resolve8854Info,
});
