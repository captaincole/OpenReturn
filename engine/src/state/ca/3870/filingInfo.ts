import type { BaseFilingInfo } from "../../../filingInfo.js";

/* One stated credit for line 1. A field is undefined while its answer waits. */
export interface StatedElectedCredit {
  factKey: string;
  /* Column (b), as stated. */
  creditCode?: string;
  /* Column (c), as stated, with cents. */
  amount?: number;
  /* Assigned to the taxpayer on FTB 3544, Part B: listed separately. */
  assigned: boolean;
}

/* FTB 3870 reads its inputs here and the credit forms' lines through the form accessor. */
export interface Form3870FilingInfo extends BaseFilingInfo {
  /* The stated credits; empty when the form does not file. */
  statedElectedCredits?: StatedElectedCredit[];
}
