/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4952Info } from "./resolveInfo.js";

export const form4952Spec = makeFormSpec({
  formId: "form-4952",
  shortId: "4952",
  displayName: "Form 4952",
  relativeDir: "federal/4952",
  register,
  resolveInfo: resolve4952Info,
});
