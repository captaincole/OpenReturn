/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3596Info } from "./resolveInfo.js";

export const form3596Spec = makeFormSpec({
  formId: "form-3596",
  shortId: "3596",
  displayName: "FTB 3596",
  relativeDir: "state/ca/3596",
  register,
  resolveInfo: resolve3596Info,
});
