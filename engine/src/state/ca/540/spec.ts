/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { resolve540Info } from "../../../filingInfoResolvers.js";
import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";

export const form540Spec = makeFormSpec({
  formId: "form-540",
  shortId: "540",
  displayName: "Form 540",
  relativeDir: "state/ca/540",
  register,
  resolveInfo: resolve540Info,
});
