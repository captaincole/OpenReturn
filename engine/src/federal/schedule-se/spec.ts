/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { filersOf } from "./copies.js";
import { resolveScheduleSEInfo } from "./resolveInfo.js";

export const scheduleSESpec = makeFormSpec({
  formId: "schedule-se",
  shortId: "schedule-se",
  displayName: "Schedule SE",
  relativeDir: "federal/schedule-se",
  register,
  resolveInfo: resolveScheduleSEInfo,
  /*
   * "If both spouses have self-employment income, each must file a separate
   * Schedule SE" (irs-1040sse-inst-2025::sec::joint-returns::b01).
   */
  copies: {
    count: (info) => Math.max(1, info ? filersOf(info).length : 1),
    select: (info, index) => info && { ...info, scheduleSECopyIndex: index },
  },
});
