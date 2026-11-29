import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8925Lines } from "./lines.js";

/* One Form 8925: one policyholder on the return. */
export interface Form8925Copy {
  /* The policyholder: the taxpayer, or the spouse on a joint return. */
  owner: "taxpayer" | "spouse";
  typeOfBusiness: string;
  /* The printed lines 1 to 4b, or why they are unsupported. */
  lines: Form8925Lines | string;
}

export interface Form8925FilingInfo extends BaseFilingInfo {
  /* The Forms 8925 of the return, one per policyholder fact, in fact order. */
  form8925Copies?: Form8925Copy[];
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form8925CopyIndex?: number;
}
