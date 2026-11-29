/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8867Info } from "./resolveInfo.js";

export const form8867Spec = makeFormSpec({
  formId: "form-8867",
  shortId: "8867",
  displayName: "Form 8867",
  relativeDir: "federal/8867",
  register,
  resolveInfo: resolve8867Info,
});
