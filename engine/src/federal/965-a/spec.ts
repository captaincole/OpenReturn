/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve965AInfo } from "./resolveInfo.js";

export const form965ASpec = makeFormSpec({
  formId: "form-965-a",
  shortId: "965-a",
  displayName: "Form 965-A",
  relativeDir: "federal/965-a",
  register,
  resolveInfo: resolve965AInfo,
});
