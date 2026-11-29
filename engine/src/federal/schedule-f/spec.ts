/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleFInfo } from "./resolveInfo.js";

export const scheduleFSpec = makeFormSpec({
  formId: "schedule-f",
  shortId: "schedule-f",
  displayName: "Schedule F",
  relativeDir: "federal/schedule-f",
  register,
  resolveInfo: resolveScheduleFInfo,
  copies: {
    count: (info) => info?.farms?.length ?? 1,
    select: (info, index) => info && { ...info, scheduleFCopyIndex: index },
  },
});
