import type { BaseFilingInfo } from "../../../filingInfo.js";

/*
 * One printed FTB 3821: the taxpayer's own credit, or one Schedule K-1's
 * ("Do not report the credit generated from the licensed cannabis business and
 * credits received from pass-through entities on the same form FTB 3821",
 * ca-3821-inst-2025::sec::specific-line-instructions::b01). A field is
 * undefined while its answer waits.
 */
export interface CannabisEquityForm {
  /* "own": line 1, the taxpayer's license; "pass_through": line 2, one K-1. */
  kind: "own" | "pass_through";
  /* The fact that fills Part I. */
  factKey: string;
  /* Line A. */
  licenseeName?: string;
  /* Line B. */
  licenseNumber?: string;
  /* The own form: the DCC approved the fee relief for the license period that begins in 2025. */
  qualified: boolean;
  /* The own form: the licensee fact does not answer the approval yet, so lines 1 to 6 wait. */
  approvalPending?: boolean;
  /* The K-1 form: line 2 as stated, with cents. */
  passThroughCredit?: number;
  /* Line 3 as stated, with cents. */
  carryover?: number;
}

/*
 * FTB 3821 reads its forms here. Schedule P (540) Section A2, Form 540 lines
 * 43 to 45, Schedule S line 2 and FTB 4197's CBIS row read them through
 * creditUsed.ts.
 */
export interface Form3821FilingInfo extends BaseFilingInfo {
  /* Every form, the own one first, then one per K-1 in the order recorded; empty when the form does not file. */
  cannabisEquityForms?: CannabisEquityForm[];
  /* The own license is held by a disregarded single member LLC. */
  cannabisEquityThroughSmllc?: boolean;
  /* The copy being filled (spec.ts); undefined is the first. */
  form3821CopyIndex?: number;
}
