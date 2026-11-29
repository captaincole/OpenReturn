/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { form3820CopyCount } from "./copies.js";
import { resolve3820Info } from "./resolveInfo.js";

export const form3820Spec = makeFormSpec({
  formId: "form-3820",
  shortId: "3820",
  displayName: "FTB 3820",
  relativeDir: "state/ca/3820",
  register,
  resolveInfo: resolve3820Info,
  // The own form, then one copy for each Schedule K-1 (3820/copies.ts).
  copies: {
    count: (info) => form3820CopyCount(info),
    select: (info, index) => info && { ...info, form3820CopyIndex: index },
  },
});
