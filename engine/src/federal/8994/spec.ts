/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8994Info } from "./resolveInfo.js";

export const form8994Spec = makeFormSpec({
  formId: "form-8994",
  shortId: "8994",
  displayName: "Form 8994",
  relativeDir: "federal/8994",
  register,
  resolveInfo: resolve8994Info,
});
