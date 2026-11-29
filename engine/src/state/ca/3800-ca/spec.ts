/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3800CaInfo } from "./resolveInfo.js";

export const form3800CaSpec = makeFormSpec({
  formId: "form-3800-ca",
  shortId: "3800-ca",
  displayName: "FTB 3800",
  relativeDir: "state/ca/3800-ca",
  register,
  resolveInfo: resolve3800CaInfo,
});
