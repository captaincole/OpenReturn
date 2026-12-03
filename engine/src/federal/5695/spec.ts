/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { separateMainHomes } from "./mainHomes.js";
import { resolve5695Info } from "./resolveInfo.js";

export const form5695Spec = makeFormSpec({
  formId: "form-5695",
  shortId: "5695",
  displayName: "Form 5695",
  relativeDir: "federal/5695",
  register,
  resolveInfo: resolve5695Info,
  /*
   * A second copy of Part II (pages 2 to 4) for the spouse's separate main home
   * on a joint return (mainHomes.ts): "Complete lines 17a through 30 of a
   * separate Form 5695 for each main home ... Attach both forms to your return"
   * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b03).
   */
  copies: {
    count: (info) => (info !== undefined && separateMainHomes(info) ? 2 : 1),
    select: (info, index) => info && { ...info, form5695Copy: index },
    laterCopyPages: [1, 2, 3],
  },
});
