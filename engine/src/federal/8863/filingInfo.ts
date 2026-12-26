import type { BaseFilingInfo } from "../../filingInfo.js";
import type { SSN } from "../../values.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";
import type { AmericanOpportunityLines, StudentCredit } from "./lines.js";
import type { RefundOutcome } from "./refund.js";

/* One column of Part III line 22. */
export interface InstitutionColumn {
  name?: string;
  /* Line 22(1), on one line. */
  address?: string;
  /* Line 22(2); undefined while the answer is missing. */
  received2025?: boolean;
  /* Line 22(3). */
  received2024Box7: boolean;
  /* Line 22(4): the 9 digits, when the line asks for the EIN and the facts hold it. */
  ein?: string;
}

/* One student's Part III (lines 20–31). */
export interface StudentPartIII {
  factKey: string;
  name: string;
  ssn?: SSN;
  institutions: InstitutionColumn[];
  /* Lines 23–26 along the form's path; a question after a "Stop!" stays undefined. */
  line23: boolean;
  line24?: boolean;
  line25?: boolean;
  line26?: boolean;
  credit: StudentCredit;
  /* Lines 27–30 for the American opportunity credit. */
  americanOpportunity?: AmericanOpportunityLines;
  /* Line 31 for the lifetime learning credit. */
  line31?: number;
  /* An answer of line 22 is missing (the EIN, or line 22(2) with no Form 1098-T). */
  waits: boolean;
  /* No Form 1098-T from any institution and no answer on why: lines 27–31 wait. */
  form1098TWaits: boolean;
}

/* One printed page 2: a student, from one institution on. A continuation page stops at line 22. */
export interface PartIIIPage {
  student: number;
  firstInstitution: number;
  continuation: boolean;
}

export interface Form8863Figured {
  students: StudentPartIII[];
  pages: PartIIIPage[];
  /* Line 1: the total of every Part III line 30. */
  line1: number;
  /* Line 10: the total of every Part III line 31. */
  line10: number;
  /* A student takes the American opportunity credit: Part I is filled. */
  americanOpportunity: boolean;
  /* Line 7: whether the refundable part is allowed. */
  refund: RefundOutcome;
  /* A student whose answers, or whose place on the return, is still asked (studentsOnReturn.ts): the totals wait. */
  studentsMissing: boolean;
  /* An IRS notice bars the AOTC this year (FORM_8862_KEYS.aotcBarredByIrs). */
  aotcBarred?: boolean;
  /*
   * The filer is claimed as a dependent on another person's return
   * (STUDENT_LOAN_KEYS.claimedAsDependent): true bars every credit; "waits"
   * while the answer is missing; undefined when the form does not ask.
   */
  claimedAsDependent?: boolean | "waits";
  /*
   * Lines 3 and 14 add "the amount of income you excluded" from Puerto Rico
   * (line-3::b01): the excludedIncome of the puerto_rico.residence fact;
   * "waits" while it is missing; undefined without the fact.
   */
  puertoRicoExcluded?: number | "waits";
  /*
   * An answer the totals need is missing (studentsMissing, the dependency
   * answer, a student's Form 1098-T exception): lines 1–19 wait.
   */
  totalsWait: boolean;
}

/*
 * Form 1116's slots: the worksheet asks foreignTaxCreditGap whether Schedule 3
 * line 1 is a gap, and Form 8978's whether line 6l is.
 */
export interface Form8863FilingInfo
  extends BaseFilingInfo, Form1116FilingInfo, Pick<Form8978FilingInfo, "form8978"> {
  form8863?: Form8863Figured;
  /* Which page 2 this copy prints (renderCopies sets it); absent means the first. */
  form8863CopyIndex?: number;
}
