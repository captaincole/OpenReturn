/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3510Info } from "./resolveInfo.js";

export const form3510Spec = makeFormSpec({
  formId: "form-3510",
  shortId: "3510",
  displayName: "FTB 3510",
  relativeDir: "state/ca/3510",
  register,
  resolveInfo: resolve3510Info,
});
