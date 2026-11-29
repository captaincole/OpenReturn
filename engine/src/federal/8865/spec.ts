/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865Info } from "./resolveInfo.js";

export const form8865Spec = makeFormSpec({
  formId: "form-8865",
  shortId: "8865",
  displayName: "Form 8865",
  relativeDir: "federal/8865",
  register,
  resolveInfo: resolve8865Info,
});
