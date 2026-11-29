/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve970Info } from "./resolveInfo.js";

export const form970Spec = makeFormSpec({
  formId: "form-970",
  shortId: "970",
  displayName: "Form 970",
  relativeDir: "federal/970",
  register,
  resolveInfo: resolve970Info,
  // One Form 970 for each LIFO election (federal/970/filingInfo.ts).
  copies: {
    count: (info) => Math.max(1, info?.form970Elections?.length ?? 1),
    select: (info, index) => info && { ...info, form970CopyIndex: index },
  },
});
