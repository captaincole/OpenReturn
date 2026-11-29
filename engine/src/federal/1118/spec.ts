/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118Info } from "./resolveInfo.js";

export const form1118Spec = makeFormSpec({
  formId: "form-1118",
  shortId: "1118",
  displayName: "Form 1118",
  relativeDir: "federal/1118",
  register,
  resolveInfo: resolve1118Info,
});
