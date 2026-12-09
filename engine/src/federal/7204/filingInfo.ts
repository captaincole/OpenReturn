import type { ContestedForeignTaxValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/* One remittance of the contested tax: a stated foreign tax the contest names. */
export interface Form7204Remittance {
  factKey: string;
  /* The stated foreign tax's amount in the foreign currency (Form 1116 Part II, columns (m) to (p)). */
  amount: number;
  /* Its date paid (Form 1116 Part II, column (l)), as stated. */
  date: string;
  /* Its Form 1116 line i country. */
  country: string;
}

/* One contested tax: one printed Form 7204. */
export interface Form7204Contest {
  key: string;
  value: Partial<ContestedForeignTaxValue>;
  /* The fields of the fact that Form 7204 needs and that are not answered yet (lines.ts missingContestAnswers). */
  missing: string[];
  /* The named stated foreign taxes that are on file, in the order named. */
  remittances: Form7204Remittance[];
  /* A named stated foreign tax is not recorded yet: line 6e waits. */
  remittanceWaiting: boolean;
  /* Line 6c: the stated one, else built; undefined while neither it nor the country code is answered. */
  referenceId?: string;
  /* Line 6c: why a stated reference ID is a gap (invalid format/length, or duplicated across copies). */
  referenceIdGap?: string;
  /* Why the content lines of this copy are gaps. */
  gap?: string;
}

export interface Form7204FilingInfo extends BaseFilingInfo {
  /* One Form 7204 for each contested tax with the election made or still to answer, in fact order. */
  form7204Contests?: Form7204Contest[];
  /* Why every content line is a gap (the decision files the form with no contest; no Form 1116). */
  form7204Gap?: string;
  /* Form 1116 Part II box (k), "Accrued": the accrual reason box instead of the cash box. */
  form7204ClaimAccrued?: boolean;
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form7204CopyIndex?: number;
}
