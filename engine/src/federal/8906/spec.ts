/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8906Info } from "./resolveInfo.js";

export const form8906Spec = makeFormSpec({
  formId: "form-8906",
  shortId: "8906",
  displayName: "Form 8906",
  relativeDir: "federal/8906",
  register,
  resolveInfo: resolve8906Info,
});
