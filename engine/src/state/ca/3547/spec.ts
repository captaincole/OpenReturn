/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3547Info } from "./resolveInfo.js";

export const form3547Spec = makeFormSpec({
  formId: "form-3547",
  shortId: "3547",
  displayName: "FTB 3547",
  relativeDir: "state/ca/3547",
  register,
  resolveInfo: resolve3547Info,
});
