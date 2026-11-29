/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5329Info } from "./resolveInfo.js";

export const form5329Spec = makeFormSpec({
  formId: "form-5329",
  shortId: "5329",
  displayName: "Form 5329",
  relativeDir: "federal/5329",
  register,
  resolveInfo: resolve5329Info,
  copies: {
    count: (info) => info?.form5329Filers?.length ?? 1,
    select: (info, index) => info && { ...info, form5329CopyIndex: index },
  },
});
