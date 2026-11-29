/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6781Info } from "./resolveInfo.js";

export const form6781Spec = makeFormSpec({
  formId: "form-6781",
  shortId: "6781",
  displayName: "Form 6781",
  relativeDir: "federal/6781",
  register,
  resolveInfo: resolve6781Info,
});
