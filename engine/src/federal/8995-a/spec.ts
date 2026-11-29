/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995AInfo } from "./resolveInfo.js";

export const form8995ASpec = makeFormSpec({
  formId: "form-8995-a",
  shortId: "8995-a",
  displayName: "Form 8995-A",
  relativeDir: "federal/8995-a",
  register,
  resolveInfo: resolve8995AInfo,
});
