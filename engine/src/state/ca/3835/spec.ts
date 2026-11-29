/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3835Info } from "./resolveInfo.js";

export const form3835Spec = makeFormSpec({
  formId: "form-3835",
  shortId: "3835",
  displayName: "FTB 3835",
  relativeDir: "state/ca/3835",
  register,
  resolveInfo: resolve3835Info,
});
