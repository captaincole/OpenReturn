/*
 * FTB 3510 line 34, residents (ca-3510-inst-2025::sec::specific-line-instructions::b05):
 * "The exemption credits from Form 540, line 32" and "The amount of other
 * allowable credits that are listed on your 2025 Schedule P (540 ...),
 * Section A1 and Section A2, column (b)." The credit for prior year AMT is
 * Section A2 line 10 itself, so it is not one of the "other" credits.
 *
 * A Section A credit's column (b) is blank with no credit and also while the
 * credit's amount waits for an answer, so line 34 waits while any of them
 * waits: a waiting credit read as 0 would overstate line 37 and line 38. A
 * column (b) that is a gap blanks line 34 behind it (gapsOnRead.ts).
 */

import type { FormAccessor } from "../../../defineForm.js";
import { numberOrBlank, sum } from "../../../money.js";
import { files3507, PRISON_LABOR_CREDIT_AVAILABLE } from "../3507/creditUsed.js";
import { sectionA2CreditsWait, type SectionA2Info } from "../schedule-p/sectionA2.js";
import type { Form3510FilingInfo } from "./filingInfo.js";

type Form = FormAccessor<object>;

const OTHER_SECTION_A_CREDITS = [
  "schedule-p.1.part3.4_prison_inmate_labor_credit_col_b",
  "schedule-p.1.part3.5_child_dependent_care_credit_col_b",
  "schedule-p.2.part3.6_credit_used_col_b",
  "schedule-p.2.part3.7_credit_used_col_b",
  "schedule-p.2.part3.8_credit_used_col_b",
  "schedule-p.2.part3.9_credit_used_col_b",
];

const CHILD_CARE_CREDIT = "form-3506.0.line.12_child_dependent_care_credit";

const blank = (form: Form, fieldId: string) => numberOrBlank(form[fieldId]) === undefined;

/* A Section A1 or A2 credit whose amount (column (a)) waits: FTB 3507 line 5, FTB 3506 line 12, the Section A2 credits. */
function sectionACreditWaits(form: Form, info: Form3510FilingInfo): boolean {
  const childCare = info.mustFile?.["form-3506"]?.value === true && blank(form, CHILD_CARE_CREDIT);
  const prisonLabor = files3507(info) && blank(form, PRISON_LABOR_CREDIT_AVAILABLE);
  // Schedule P's own info slots are on the same return's info (the engine passes the whole return).
  const a2 = sectionA2CreditsWait(form, info as unknown as SectionA2Info);
  return childCare || prisonLabor || a2;
}

/* Line 34; undefined while Form 540 line 32 or a Section A credit waits. */
export function line34(form: Form, info: Form3510FilingInfo): number | undefined {
  const exemptionCredits = numberOrBlank(form["form-540.line.32_exemption_credits"]);
  if (exemptionCredits === undefined || sectionACreditWaits(form, info)) return undefined;
  return sum(exemptionCredits, ...OTHER_SECTION_A_CREDITS.map((id) => form[id]));
}
