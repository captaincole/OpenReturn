/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8881Info } from "./resolveInfo.js";

export const form8881Spec = makeFormSpec({
  formId: "form-8881",
  shortId: "8881",
  displayName: "Form 8881",
  relativeDir: "federal/8881",
  register,
  resolveInfo: resolve8881Info,
});
