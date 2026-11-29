/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3805pInfo } from "./resolveInfo.js";

export const form3805pSpec = makeFormSpec({
  formId: "form-3805p",
  shortId: "3805p",
  displayName: "FTB 3805P",
  relativeDir: "state/ca/3805p",
  register,
  resolveInfo: resolve3805pInfo,
});
