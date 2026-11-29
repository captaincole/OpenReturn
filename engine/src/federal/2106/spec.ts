/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2106Info } from "./resolveInfo.js";

export const form2106Spec = makeFormSpec({
  formId: "form-2106",
  shortId: "2106",
  displayName: "Form 2106",
  relativeDir: "federal/2106",
  register,
  resolveInfo: resolve2106Info,
});
