import type {
  CaHistoricRehabAllocationFactValue,
  CaHistoricRehabRecaptureFactValue,
} from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/*
 * The stated inputs of FTB 3835, checked. `allocation` is undefined while it
 * is missing or not complete; `carryover` while it is not stated. A recapture
 * event that is not complete is undefined too, and its key is in the form's
 * missing inputs.
 */
export interface HistoricRehabInputs {
  allocation?: CaHistoricRehabAllocationFactValue;
  carryover?: number;
  /* Present when a recapture event is stated. */
  recapture?: CaHistoricRehabRecaptureFactValue;
  /* A recapture event is stated but not complete. */
  recaptureWaits: boolean;
}

/*
 * FTB 3835 reads its inputs here. Form 540 lines 43 to 45 and 63, Schedule P
 * (540) Section B2, Schedule S line 2, FTB 3503, FTB 3801-CR and FTB 3804-CR
 * read the credit through creditUsed.ts.
 */
export interface Form3835FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  historicRehab?: HistoricRehabInputs;
}
