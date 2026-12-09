import type {
  ForeignCorporationTransferAnswers,
  ForeignCorporationTransferOwner,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/* One Form 926: one transferee foreign corporation and the property given to it. */
export interface Form926Copy {
  /* The transfer fact; absent when the decision or an unmatched GRA files the form with none. */
  key?: string;
  owner: ForeignCorporationTransferOwner;
  answers?: ForeignCorporationTransferAnswers;
  /* Line 11: the gain recognition agreement facts (Form 8838) that name this transfer. */
  gainRecognitionAgreementKeys: string[];
  /* The answers the form needs that the fact lacks: the content lines wait while any is. */
  missing: string[];
  /* Why every content line is a gap. */
  gap?: string;
}

export interface Form926FilingInfo extends BaseFilingInfo {
  /* One Form 926 for each transferee corporation, in the order recorded (spec.ts copies). */
  form926Copies?: Form926Copy[];
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form926CopyIndex?: number;
}
