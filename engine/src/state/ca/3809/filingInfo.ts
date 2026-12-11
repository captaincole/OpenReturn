import type { CaTtaBusinessFactValue, CaTtaIncomeItem } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ApportionmentInputs, NolRow } from "./lines.js";

/*
 * The stated inputs of FTB 3809, checked. A field is undefined while its
 * answer waits or is not complete.
 */
export interface TtaInputs {
  business?: CaTtaBusinessFactValue;
  /* Worksheet I, Section A; asked of an operator only. */
  apportionment?: ApportionmentInputs;
  /* Worksheet I, Section B. */
  incomeItems?: CaTtaIncomeItem[];
  /*
   * Schedule Z line 8B column (b): as stated, less the part the taxpayer
   * states ran out (decision 3809-1).
   */
  hiringCarryover?: number;
  /* The part of hiringCarryover whose period ends with 2025. */
  hiringEndsIn2025?: number;
  /* Earliest origination year of the hiring credit carryover, as stated. */
  hiringCreditOriginationYear?: number;
  /*
   * Schedule Z line 9B column (b): as stated, 0 when its period ran out with
   * no extension, or less the part that ran out past an extension (decision
   * 3809-1).
   */
  salesCarryover?: number;
  /* The part of salesCarryover whose extended period ends with 2025. */
  salesEndsIn2025?: number;
  /*
   * The casualty and disaster losses and Schedule A business deductions of
   * the TTA business that Worksheet II line 1 takes off (decision 3809-3);
   * asked with a TTA NOL carryover above 0.
   */
  worksheetIIItemizedDeductions?: number;
  /*
   * Worksheet II column (b), the rows above 0, without the losses from before
   * 2008 when their period ran out with no extension (decision 3809-1).
   */
  nolRows?: NolRow[];
}

/*
 * FTB 3809 reads its inputs here. Form 540 lines 43 to 45, Schedule P (540)
 * Section B2, Schedule S line 2, FTB 3801-CR and FTB 3804-CR read the credit
 * carryovers here too (creditUsed.ts), and Schedule CA (540) line 9b3 reads
 * the form's line 3b.
 */
export interface Form3809FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  tta?: TtaInputs;
}
