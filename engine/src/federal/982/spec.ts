/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve982Info } from "./resolveInfo.js";

export const form982Spec = makeFormSpec({
  formId: "form-982",
  shortId: "982",
  displayName: "Form 982",
  relativeDir: "federal/982",
  register,
  resolveInfo: resolve982Info,
});
