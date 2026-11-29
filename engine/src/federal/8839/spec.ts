/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8839Info } from "./resolveInfo.js";

export const form8839Spec = makeFormSpec({
  formId: "form-8839",
  shortId: "8839",
  displayName: "Form 8839",
  relativeDir: "federal/8839",
  register,
  resolveInfo: resolve8839Info,
});
