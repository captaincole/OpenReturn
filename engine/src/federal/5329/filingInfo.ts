import type { IraOwner } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form2555FilingInfo } from "../2555/filingInfo.js";
import type { ExcessPartLines } from "./excessParts.js";
import type { RothPhaseOut } from "./iraLimits.js";
import type { EarlyDistributionRow } from "./lines.js";
import type { PartIXLines } from "./partIX.js";

/* One person's early distributions: Form 5329 Part I, one form per person. */
export interface EarlyDistributionPerson {
  owner: IraOwner;
  /* The person's 1099-Rs that put an amount above 0 on line 1. */
  rows: EarlyDistributionRow[];
  /* Why the engine cannot figure line 1 for this person (lines 1–4 are unsupported). */
  gap?: string;
  /* An answer line 1 needs is not in yet (Form 8606 asks for it): lines 1–4 wait. */
  pending: boolean;
  /* Form 5329 must file for this person: an exception or a code S row (not the Schedule 2 path). */
  needsForm: boolean;
  /* The 1099-R facts behind the rows. */
  factKeys: string[];
}

/*
 * One part of Parts II to IX for one person: blank (nothing applies), its
 * lines, a case the engine does not figure, or waiting for an answer.
 */
export type PartRead<T> =
  | { kind: "blank" }
  | { kind: "lines"; lines: T }
  | { kind: "gap"; reason: string }
  | { kind: "waits"; keys: string[] };

/* Part IV before the modified AGI: the bindings finish it with Form 1040 line 11a. */
export interface RothPartInputs {
  /* Line 18. */
  priorExcess: number;
  /* Lines 19 and 23: the 2025 Roth IRA contributions. */
  contributions: number;
  /* Worksheet 2-2 line 6: the smaller of the age limit and the compensation. */
  baseLimit: number;
  /* Worksheet 2-2 line 9: the 2025 traditional IRA contributions. */
  traditionalContributions: number;
  /* Line 20 (0 with no prior excess). */
  distributions: number;
  yearEndValue?: number;
  phaseOut: RothPhaseOut;
  /* Worksheet 2-1 line 2. */
  conversionIncome: number;
}

export interface Form5329Accounts {
  /* Part II is a gap or blank: the engine reads no Form 1099-Q or 1099-QA. */
  partII: PartRead<never>;
  partIII: PartRead<ExcessPartLines>;
  partIV: PartRead<RothPartInputs>;
  partV: PartRead<ExcessPartLines>;
  partVI: PartRead<ExcessPartLines>;
  partVII: PartRead<ExcessPartLines>;
  partVIII: PartRead<{ excess2025: number; tax: number | undefined }>;
  partIX: PartRead<PartIXLines>;
}

/* One Form 5329: the person, Part I (absent with no early distribution) and Parts II–IX. */
export interface Form5329Filer {
  owner: IraOwner;
  partI?: EarlyDistributionPerson;
  accounts: Form5329Accounts;
}

export interface Form5329FilingInfo
  extends BaseFilingInfo, Pick<Form2555FilingInfo, "form2555Filers"> {
  /* Each person with an early distribution in income, or one the engine cannot figure. */
  earlyDistributionPeople?: EarlyDistributionPerson[];
  /* One Form 5329 per person (irs-5329-inst-2025::sec::specific-instructions::b01), the taxpayer first. */
  form5329Filers?: Form5329Filer[];
  /* Which person this copy is for (renderCopies sets it); absent means the first. */
  form5329CopyIndex?: number;
  /*
   * No Form 5329 files, and Schedule 2 line 8 takes the 10% directly with its
   * box checked (irs-1040-inst-2025::sec::line-8::b01–b02).
   */
  earlyDistributionTaxWithoutForm?: boolean;
}
