/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3809Info } from "./resolveInfo.js";

export const form3809Spec = makeFormSpec({
  formId: "form-3809",
  shortId: "3809",
  displayName: "FTB 3809",
  relativeDir: "state/ca/3809",
  register,
  resolveInfo: resolve3809Info,
});
