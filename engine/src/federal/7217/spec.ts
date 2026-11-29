/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve7217Info } from "./resolveInfo.js";

export const form7217Spec = makeFormSpec({
  formId: "form-7217",
  shortId: "7217",
  displayName: "Form 7217",
  relativeDir: "federal/7217",
  register,
  resolveInfo: resolve7217Info,
});
