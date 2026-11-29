import type { AccountingMethodChangeFactValue } from "../../facts/kinds/accountingMethodChange.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/* One Form 3115: the change, and what the form reads from the activity whose method changes. */
export interface Form3115Copy {
  key: string;
  change: AccountingMethodChangeFactValue;
  /* The six-digit code of the business or farm (Schedule C line B, Schedule F line B); none for a rental. */
  activityCode?: string;
}

export interface Form3115FilingInfo extends BaseFilingInfo {
  /* One Form 3115 per change on this return, in the order recorded. */
  form3115Copies?: Form3115Copy[];
  /* Which copy this one is (renderCopies sets it); absent means the first. */
  form3115CopyIndex?: number;
}
