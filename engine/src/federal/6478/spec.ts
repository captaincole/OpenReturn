/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6478Info } from "./resolveInfo.js";

export const form6478Spec = makeFormSpec({
  formId: "form-6478",
  shortId: "6478",
  displayName: "Form 6478",
  relativeDir: "federal/6478",
  register,
  resolveInfo: resolve6478Info,
});
