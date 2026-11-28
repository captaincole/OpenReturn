/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8606Info } from "./resolveInfo.js";

export const form8606Spec = makeFormSpec({
  formId: "form-8606",
  shortId: "8606",
  displayName: "Form 8606",
  relativeDir: "federal/8606",
  register,
  resolveInfo: resolve8606Info,
  copies: {
    count: (info) => info?.form8606Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form8606CopyIndex: index },
  },
});
