/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolve3872Info } from "./resolveInfo.js";

export const form3872Spec = makeFormSpec({
  formId: "form-3872",
  shortId: "3872",
  displayName: "FTB 3872",
  relativeDir: "state/ca/3872",
  register,
  resolveInfo: resolve3872Info,
  /* Part I holds one disaster: one copy for each request (3872/resolveInfo.ts). */
  copies: {
    count: (info) => info?.disasterReliefRequests?.length ?? 1,
    select: (info, index) =>
      info && { ...info, disasterReliefRequest: info.disasterReliefRequests?.[index] },
  },
});
