import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleLepRequest } from "./lines.js";

export interface ScheduleLepFilingInfo extends BaseFilingInfo {
  /*
   * One Schedule LEP for each person on the return who asks, the taxpayer
   * first: "file a separate form for each spouse even if both spouses prefer
   * the same alternative language" (irs-1040slep-form-2025::sec::joint-return::b01).
   * Absent when the form does not file.
   */
  scheduleLepRequests?: ScheduleLepRequest[];
  /* Which person this copy is for (renderCopies sets it); absent means the first. */
  scheduleLepCopyIndex?: number;
}
