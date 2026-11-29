/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve926Info } from "./resolveInfo.js";

export const form926Spec = makeFormSpec({
  formId: "form-926",
  shortId: "926",
  displayName: "Form 926",
  relativeDir: "federal/926",
  register,
  resolveInfo: resolve926Info,
});
