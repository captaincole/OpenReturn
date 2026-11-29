/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8609AInfo } from "./resolveInfo.js";

export const form8609ASpec = makeFormSpec({
  formId: "form-8609-a",
  shortId: "8609-a",
  displayName: "Form 8609-A",
  relativeDir: "federal/8609-a",
  register,
  resolveInfo: resolve8609AInfo,
  // One Form 8609-A for each building (federal/8609-a/resolveInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8609ACopies?.length ?? 1),
    select: (info, index) => info && { ...info, form8609ACopyIndex: index },
    laterCopyPages: [0],
  },
});
