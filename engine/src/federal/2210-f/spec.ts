/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve2210FInfo } from "./resolveInfo.js";

export const form2210FSpec = makeFormSpec({
  formId: "form-2210-f",
  shortId: "2210-f",
  displayName: "Form 2210-F",
  relativeDir: "federal/2210-f",
  register,
  resolveInfo: resolve2210FInfo,
});
