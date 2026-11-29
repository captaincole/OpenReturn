/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve6251Info } from "./resolveInfo.js";

export const form6251Spec = makeFormSpec({
  formId: "form-6251",
  shortId: "6251",
  displayName: "Form 6251",
  relativeDir: "federal/6251",
  register,
  resolveInfo: resolve6251Info,
});
