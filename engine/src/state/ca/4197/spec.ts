/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { form4197CopyCount } from "./lines.js";
import { resolve4197Info } from "./resolveInfo.js";

export const form4197Spec = makeFormSpec({
  formId: "form-4197",
  shortId: "4197",
  displayName: "FTB 4197",
  relativeDir: "state/ca/4197",
  register,
  resolveInfo: resolve4197Info,
  // More items than a part's five rows: another FTB 4197 (4197/lines.ts).
  copies: {
    count: (info) => form4197CopyCount(info?.taxExpenditurePartI, info?.taxExpenditurePartII),
    select: (info, index) => info && { ...info, form4197CopyIndex: index },
  },
});
