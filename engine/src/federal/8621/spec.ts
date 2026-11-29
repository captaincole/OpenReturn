/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8621Info } from "./resolveInfo.js";

export const form8621Spec = makeFormSpec({
  formId: "form-8621",
  shortId: "8621",
  displayName: "Form 8621",
  relativeDir: "federal/8621",
  register,
  resolveInfo: resolve8621Info,
  // One Form 8621 for each fund that files (federal/8621/totals.ts).
  copies: {
    count: (info) => info?.form8621Totals?.filed.length ?? 1,
    select: (info, index) => info && { ...info, form8621CopyIndex: index },
  },
});
