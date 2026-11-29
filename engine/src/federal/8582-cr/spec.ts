/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8582CRInfo } from "./resolveInfo.js";

export const form8582CRSpec = makeFormSpec({
  formId: "form-8582-cr",
  shortId: "8582-cr",
  displayName: "Form 8582-CR",
  relativeDir: "federal/8582-cr",
  register,
  resolveInfo: resolve8582CRInfo,
});
