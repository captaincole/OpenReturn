/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3853Info } from "./resolveInfo.js";

export const form3853Spec = makeFormSpec({
  formId: "form-3853",
  shortId: "3853",
  displayName: "FTB 3853",
  relativeDir: "state/ca/3853",
  register,
  resolveInfo: resolve3853Info,
});
