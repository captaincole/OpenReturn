/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2210Info } from "./resolveInfo.js";

export const form2210Spec = makeFormSpec({
  formId: "form-2210",
  shortId: "2210",
  displayName: "Form 2210",
  relativeDir: "federal/2210",
  register,
  resolveInfo: resolve2210Info,
});
