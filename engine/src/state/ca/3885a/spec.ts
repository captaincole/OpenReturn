/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3885AInfo } from "./resolveInfo.js";

/* FTB 3885A (one per activity) feeds Schedule CA lines 3 and 5. */
export const form3885ASpec = makeFormSpec({
  formId: "form-3885a",
  shortId: "3885a",
  displayName: "FTB 3885A",
  relativeDir: "state/ca/3885a",
  register,
  resolveInfo: resolve3885AInfo,
  copies: {
    count: (info) => info?.form3885aActivities?.length ?? 1,
    select: (info, index) => info && { ...info, form3885aCopyIndex: index },
  },
});
