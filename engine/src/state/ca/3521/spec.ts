/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3521Info } from "./resolveInfo.js";

export const form3521Spec = makeFormSpec({
  formId: "form-3521",
  shortId: "3521",
  displayName: "FTB 3521",
  relativeDir: "state/ca/3521",
  register,
  resolveInfo: resolve3521Info,
});
