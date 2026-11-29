/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { form3814CopyCount } from "./copies.js";
import { resolve3814Info } from "./resolveInfo.js";

export const form3814Spec = makeFormSpec({
  formId: "form-3814",
  shortId: "3814",
  displayName: "FTB 3814",
  relativeDir: "state/ca/3814",
  register,
  resolveInfo: resolve3814Info,
  // More donations than Part I's 21 rows: "use additional forms FTB 3814" (3814/copies.ts).
  copies: {
    count: (info) => form3814CopyCount(info?.freshFruitDonations?.length ?? 0),
    select: (info, index) => info && { ...info, form3814CopyIndex: index },
  },
});
