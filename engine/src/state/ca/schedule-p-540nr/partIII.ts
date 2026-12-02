/*
 * Schedule P (540NR) Part III, credits that reduce tax. The balance lines 3,
 * 11 and 25 and every credit row are Schedule P (540)'s rules (bindings.ts,
 * fromScheduleP.ts): the Part III instructions are the resident's, with Form
 * 540NR in place of Form 540 (ca-540nr-sched-p-inst-2025::sec::how-to-compute-the-limitation::b02,
 * ::column-a-through-column-d-instructions::b01). Lines 1, 2 and 22 read other
 * lines than the resident's and are here.
 *
 * Each credit form a row takes (FTB 3506, 3507, 3510, 3541, 3801-CR,
 * 3804-CR, Schedule S) is figured for Form 540 only (540nr/californiaForms.ts),
 * so a row whose form this return needs is that form's gap; with none needed
 * the row is Schedule P (540)'s: blank when no credit is taken. Section B1
 * (lines 12 to 15) takes the Form 540NR worksheets (sectionB1.ts).
 */

import { numberOrBlank } from "../../../money.js";
import type { Bind } from "./fromScheduleP.js";
import { SECTION_B1_BINDINGS } from "./sectionB1.js";

// Line 1: "Enter the amount from Form 540NR, line 42" (the form).
const line1: Bind = (form) =>
  numberOrBlank(form["form-540nr.1.line.42_tax_before_special_credits"]);

// Line 2: "Enter the tentative minimum tax from Side 2, Part II, line 43" (the form).
const line2: Bind = (form) => numberOrBlank(form["1.line.43_california_tmt"]);

// Line 22: "Enter your alternative minimum tax from Side 2, Part II, line 45" (the form).
const line22: Bind = (form) => numberOrBlank(form["1.line.45_alternative_minimum_tax"]);

/*
 * Line 10's blank after "Code: 188 Credit for prior year alternative minimum
 * tax ____________________" (ca-540nr-sched-p-face-2025::sec::face-part-iii::b01).
 * No text says what it holds: the column instructions put the credit in
 * column (a) (::column-a-through-column-d-instructions::b01), Section A2 asks
 * for "the credit code and credit name in the space provided"
 * (::how-to-compute-the-limitation::b03), and line 10 prints both. Blank by
 * the form: there is nothing left to enter (QUESTIONS.md).
 */
const line10Entry: Bind = () => undefined;

export const PART_III_BINDINGS: Readonly<Record<string, Bind>> = {
  "2.part3.1_tax_from_form_540nr_line_42": line1,
  "2.part3.2_tentative_minimum_tax": line2,
  "2.part3.10_prior_year_amt_entry": line10Entry,
  ...SECTION_B1_BINDINGS,
  "2.part3.22_alternative_minimum_tax_col_c": line22,
};

/* The credit form each Part III row takes (the Credit Table, ca-540nr-sched-p-inst-2025::sec::credit-table::b01 to b03). */
const ROW_FORMS: Readonly<Record<number, readonly string[]>> = {
  4: ["form-3507"],
  5: ["form-3506"],
  6: ["form-3541"],
  7: ["form-3541"],
  10: ["form-3510"],
  16: ["form-3541", "form-3801-cr"],
  17: ["form-3541", "form-3801-cr"],
  18: ["form-3541", "form-3801-cr"],
  20: ["schedule-s"],
  21: ["form-3804-cr"],
};

const PART_III = ".part3.";

/* "2.part3.16_credit_code" → 16; undefined for a field outside Part III. */
function rowOf(field: string): number | undefined {
  const start = field.indexOf(PART_III);
  if (start < 0) return undefined;
  const rest = field.slice(start + PART_III.length);
  return Number(rest.slice(0, rest.indexOf("_")));
}

/* The credit forms a Part III field takes: a gap first when the return needs one. */
export function creditFormsOf(field: string): readonly string[] {
  const row = rowOf(field);
  return row === undefined ? [] : (ROW_FORMS[row] ?? []);
}
