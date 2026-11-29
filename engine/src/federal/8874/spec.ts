/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8874Info } from "./resolveInfo.js";

export const form8874Spec = makeFormSpec({
  formId: "form-8874",
  shortId: "8874",
  displayName: "Form 8874",
  relativeDir: "federal/8874",
  register,
  resolveInfo: resolve8874Info,
});
