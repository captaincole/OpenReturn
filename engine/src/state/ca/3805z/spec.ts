/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3805ZInfo } from "./resolveInfo.js";

export const form3805ZSpec = makeFormSpec({
  formId: "form-3805z",
  shortId: "3805z",
  displayName: "FTB 3805Z",
  relativeDir: "state/ca/3805z",
  register,
  resolveInfo: resolve3805ZInfo,
});
