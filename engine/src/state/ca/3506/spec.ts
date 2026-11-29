/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3506Info } from "./resolveInfo.js";

export const form3506Spec = makeFormSpec({
  formId: "form-3506",
  shortId: "3506",
  displayName: "FTB 3506",
  relativeDir: "state/ca/3506",
  register,
  resolveInfo: resolve3506Info,
});
