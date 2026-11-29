/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3805VInfo } from "./resolveInfo.js";

export const form3805VSpec = makeFormSpec({
  formId: "form-3805v",
  shortId: "3805v",
  displayName: "FTB 3805V",
  relativeDir: "state/ca/3805v",
  register,
  resolveInfo: resolve3805VInfo,
});
