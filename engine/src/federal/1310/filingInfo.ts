import type { DateOfDeath, Decedent } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { SSN } from "../../values.js";
import type { PartOneLine, PartTwo } from "./lines.js";

/* The header's claimant block; a part is undefined while its answer is missing. */
export interface Form1310Claimant {
  name?: string;
  ssn?: SSN;
  street?: string;
  apt?: string;
  cityLine?: string;
  /* Part III, "Phone no. (optional)": 10 digits. */
  phone?: string;
}

/* One Form 1310: one decedent's refund claim (specific-instructions::b01: one form for each spouse). */
export interface Form1310Copy {
  decedent: Decedent;
  /* The claim fact the copy prints. */
  factKey: string;
  line: PartOneLine;
  decedentName?: string;
  decedentSsn?: SSN;
  dateOfDeath?: DateOfDeath;
  claimant: Form1310Claimant;
  /* Line C only; undefined while an answer is missing. */
  partTwo?: PartTwo;
}

export interface Form1310FilingInfo extends BaseFilingInfo {
  /* The dates of death on record (Form 1040's "Deceased" spaces read them too). */
  datesOfDeath?: Partial<Record<Decedent, DateOfDeath>>;
  /* The Forms 1310 the return files, the taxpayer's first; empty when none files. */
  form1310Copies?: Form1310Copy[];
  /* The copy a later printed form shows (render/renderCopies.ts); 0 or absent: the first. */
  form1310CopyIndex?: number;
}
