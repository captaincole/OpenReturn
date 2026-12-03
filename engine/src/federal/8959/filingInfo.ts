import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Money } from "../../money.js";
import type { Form4137FilingInfo } from "../4137/filingInfo.js";
import type { Form8919FilingInfo } from "../8919/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";

/* Lines 2 and 3 add a second Form 4137 and Form 8919 (a spouse's) from their filers; line 8 a second Schedule SE. */
export interface Form8959FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form4137FilingInfo, "form4137Filers">,
    Pick<Form8919FilingInfo, "form8919Filers">,
    Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> {
  w2MedicareWagesTotal?: Money;
  /* Line 19 before rounding: W-2 box 6, plus box 12 codes B and N of every W-2 but a railroad's. */
  w2MedicareTaxWithheld?: Money;
  /* Line 14 before rounding: W-2 box 14 RRTA compensation and Form CT-2 line 2. Absent: no RRTA. */
  railroadCompensationTotal?: Money;
  /* Line 23 before rounding: W-2 box 14 Additional Medicare Tax and Form CT-2 line 3. */
  railroadAdditionalMedicareWithheld?: Money;
  /* Why line 14 (and Part III) cannot be read from a railroad W-2. */
  railroadCompensationGap?: string;
  /* Why line 23 cannot be read from a railroad W-2. */
  railroadWithholdingGap?: string;
}
