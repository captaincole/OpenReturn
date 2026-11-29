/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3870Info } from "./resolveInfo.js";

export const form3870Spec = makeFormSpec({
  formId: "form-3870",
  shortId: "3870",
  displayName: "FTB 3870",
  relativeDir: "state/ca/3870",
  register,
  resolveInfo: resolve3870Info,
});
