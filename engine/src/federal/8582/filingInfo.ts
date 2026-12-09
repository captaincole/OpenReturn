import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import type { ScheduleEFilingInfo } from "../schedule-e/filingInfo.js";

/* Parts IV and V read Schedule E's properties; the MFS caution reads living apart. */
export interface Form8582FilingInfo
  extends
    BaseFilingInfo,
    Pick<
      ScheduleEFilingInfo,
      | "rentalProperties"
      | "rentalPropertiesOverflow"
      | "passiveK1Activities"
      | "passThroughEntities"
      | "passThroughLimitContext"
    >,
    Pick<Form1040FilingInfo, "livedApartFromSpouseAllYear">,
    // MANUAL EDIT: line 6 waits for a business's Schedule 1 line 3, as line 10 does.
    Pick<Schedule1FilingInfo, "hasBusiness" | "educatorExpenses">,
    // A passive rental's Form 4797 gains and losses go in Parts IV and V (part-iv-2::b01).
    Pick<Form4797FilingInfo, "form4797Activities"> {
  // MANUAL EDIT: line 6. W-2 box 12 code T total; undefined with none.
  adoptionBenefits?: number;
  /* Which copy this render prints: copy n holds the nth Part IX activity (spec.ts); absent means the first. */
  form8582CopyIndex?: number;
}
