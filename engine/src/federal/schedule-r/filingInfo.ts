import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form2441FilingInfo } from "../2441/filingInfo.js";
import type { Form4563FilingInfo } from "../4563/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";

/*
 * Schedule R reads the ages (with date of death), the MFS lived-apart answer
 * (Form 1040's slot), residency/Form 4563, and the upstream credit slots for
 * line 21 (Schedule 3 lines 1, 2 and 6l: Forms 1116, 2441 and 8978). Lines
 * 13a, 14 and 21 read Form 1040 and Schedule 3 through the form accessor.
 */
export interface ScheduleRFilingInfo
  extends
    BaseFilingInfo,
    Pick<Form1040FilingInfo, "livedApartFromSpouseAllYear">,
    Form1116FilingInfo,
    Form2441FilingInfo,
    Form4563FilingInfo,
    Pick<Form8978FilingInfo, "form8978"> {
  /** Part I: age 65 or older at year-end, or at death (reached65ByDeath). */
  scheduleRTaxpayerOver65?: boolean;
  scheduleRSpouseOver65?: boolean;
  /** Part I (non-joint returns): IRC § 22(f) nonresident/dual-status alien check; undefined while unanswered. */
  scheduleRNonresidentAlien?: boolean;
  /** Table 1 AGI ceiling when eligible apart from AGI (whoFilesByLines.ts); undefined when ineligible regardless of AGI. */
  scheduleRAgiLimit?: number;
  /** Part I: retired on permanent and total disability, for a person under 65; undefined when not asked. */
  scheduleRTaxpayerRetiredOnDisability?: boolean;
  scheduleRSpouseRetiredOnDisability?: boolean;
  /** Line 11: each person's taxable disability income (code 3 pensions before mandatory retirement age + W-2/§ 105(a) pay). */
  scheduleRTaxpayerDisabilityIncome?: number;
  scheduleRSpouseDisabilityIncome?: number;
  /** Part II box. */
  scheduleRPhysicianStatementOnFile?: boolean;
  /** Line 13b. */
  scheduleRNontaxablePensions?: number;
}
