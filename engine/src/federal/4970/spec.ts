/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve4970Info } from "./resolveInfo.js";

export const form4970Spec = makeFormSpec({
  formId: "form-4970",
  shortId: "4970",
  displayName: "Form 4970",
  relativeDir: "federal/4970",
  register,
  resolveInfo: resolve4970Info,
});
