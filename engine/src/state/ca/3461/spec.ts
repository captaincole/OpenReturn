/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3461Info } from "./resolveInfo.js";

export const form3461Spec = makeFormSpec({
  formId: "form-3461",
  shortId: "3461",
  displayName: "FTB 3461",
  relativeDir: "state/ca/3461",
  register,
  resolveInfo: resolve3461Info,
});
