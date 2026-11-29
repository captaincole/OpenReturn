/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveTTimberInfo } from "./resolveInfo.js";

export const formTTimberSpec = makeFormSpec({
  formId: "form-t-timber",
  shortId: "t-timber",
  displayName: "Form T (Timber)",
  relativeDir: "federal/t-timber",
  register,
  resolveInfo: resolveTTimberInfo,
});
