/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve540TwoEZInfo } from "./resolveInfo.js";

export const form540TwoEZSpec = makeFormSpec({
  formId: "form-540-2ez",
  shortId: "540-2ez",
  displayName: "Form 540 2EZ",
  relativeDir: "state/ca/540-2ez",
  register,
  resolveInfo: resolve540TwoEZInfo,
});
