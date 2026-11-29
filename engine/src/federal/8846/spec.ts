/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8846Info } from "./resolveInfo.js";

export const form8846Spec = makeFormSpec({
  formId: "form-8846",
  shortId: "8846",
  displayName: "Form 8846",
  relativeDir: "federal/8846",
  register,
  resolveInfo: resolve8846Info,
});
