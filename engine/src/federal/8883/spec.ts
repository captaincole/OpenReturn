/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8883Info } from "./resolveInfo.js";

export const form8883Spec = makeFormSpec({
  formId: "form-8883",
  shortId: "8883",
  displayName: "Form 8883",
  relativeDir: "federal/8883",
  register,
  resolveInfo: resolve8883Info,
  // One Form 8883 per target corporation, and a new one for each later year's change (federal/8883/figures.ts).
  copies: {
    count: (info) => Math.max(1, info?.form8883Statements?.length ?? 1),
    select: (info, index) => info && { ...info, form8883CopyIndex: index },
  },
});
