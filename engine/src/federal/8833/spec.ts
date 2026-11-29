/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8833Info } from "./resolveInfo.js";

export const form8833Spec = makeFormSpec({
  formId: "form-8833",
  shortId: "8833",
  displayName: "Form 8833",
  relativeDir: "federal/8833",
  register,
  resolveInfo: resolve8833Info,
  // One Form 8833 for each treaty-based return position (federal/8833/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8833Positions?.length ?? 1),
    select: (info, index) => info && { ...info, form8833CopyIndex: index },
  },
});
