/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3801CRInfo } from "./resolveInfo.js";

export const form3801CRSpec = makeFormSpec({
  formId: "form-3801-cr",
  shortId: "3801-cr",
  displayName: "FTB 3801-CR",
  relativeDir: "state/ca/3801-cr",
  register,
  resolveInfo: resolve3801CRInfo,
});
