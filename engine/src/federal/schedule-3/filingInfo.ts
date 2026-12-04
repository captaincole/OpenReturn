import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form3800Info } from "../3800/tax.js";
import type { CreditLimitInfo } from "../8396/creditGap.js";
import type { Form8801FilingInfo } from "../8801/filingInfo.js";
import type { Form8863FilingInfo } from "../8863/filingInfo.js";
import type { Form8880FilingInfo } from "../8880/filingInfo.js";
import type { Form8911FilingInfo } from "../8911/filingInfo.js";
import type { Form8912FilingInfo } from "../8912/filingInfo.js";
import type { Form8936FilingInfo } from "../8936/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";

/*
 * MANUAL EDIT: line 4 reads Form 8880's filing info to tell a gap from "no
 * credit". Line 6g reads Form 8396's gap, which needs the certificate and
 * Worksheet B's slots. Line 3 reads Form 8863's to tell a gap from "no credit".
 * Lines 6f and 6m read Form 8936's vehicles. Line 1 reads Form 1116's foreign
 * tax, a K-1's included. Line 6b reads Form 8801's 2024 lines. Line 6j reads
 * Form 8911's Schedules A. Line 6a reads Form 3800's sources. Line 6l reads
 * Form 8978's line 14 total. Line 6i reads Form 8834's passive carryovers
 * (in Form 3800's, through Form 8582-CR). Line 6k reads Form 8912's Parts III
 * and IV. Lines 10, 11, 13a, 13b and 13d read Part II's own slots below; line
 * 13c reads Form 3800's sources, and line 13z Form 1116's line 22 gap and Part II's 1062NL slot.
 */

/*
 * Schedule 3 lines 10, 11, 13a, 13b, 13d and 13z's 1062NL in whole dollars, from the facts
 * (resolvePartTwo.ts). Form 1040 line 31 reads them too, so it reads no
 * Schedule 3 field (partTwo.ts).
 */
export interface Schedule3PartTwoInfo extends BaseFilingInfo {
  /* Line 10: the payment with an extension; undefined with none. */
  schedule3ExtensionPayment?: number;
  /* Line 11: the excess social security tax of both spouses; undefined with none or with a gap. */
  schedule3ExcessSocialSecurity?: number;
  /* Why line 11 is unsupported. */
  schedule3ExcessSocialSecurityGap?: string;
  /* Line 13a: the K-1 code H tax on undistributed capital gains; undefined with none. */
  schedule3UndistributedGainsTax?: number;
  /* Line 13b: the section 1341 credit; undefined with none, or while it waits. */
  schedule3ClaimOfRightCredit?: number;
  /* Why line 13b is unsupported: the stated method is the Schedule A deduction (Method 1). */
  schedule3ClaimOfRightGap?: string;
  /* Line 13b waits for the earlier year's tax, as filed or refigured. */
  schedule3ClaimOfRightWaits?: boolean;
  /* Line 13d: the deferred part of a 2025 triggered net 965 tax liability; undefined with none. */
  schedule3DeferredSection965?: number;
  /* Why line 13d is unsupported (Form 965-A's Parts I and IV differ). */
  schedule3DeferredSection965Gap?: string;
  /* Line 13d waits for a triggered liability's answers. */
  schedule3DeferredSection965Waits?: boolean;
  /* Line 13z, "1062NL": 75% of the section 1062 applicable net tax liability; undefined with none. */
  schedule3FarmlandTaxDeferred?: number;
}

export type Schedule3FilingInfo = Schedule3PartTwoInfo &
  Form3800Info &
  Form8912FilingInfo &
  CreditLimitInfo &
  Form8978FilingInfo &
  Form8880FilingInfo &
  Form8911FilingInfo &
  Form8863FilingInfo &
  Form8936FilingInfo &
  Form1116FilingInfo &
  Form8801FilingInfo;
