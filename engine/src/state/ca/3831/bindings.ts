/*
 * FTB 3831, Homeless Hiring Tax Credit, for an individual on Form 540.
 * Question A, Worksheet 1 and line 1 figure the credit of the taxpayer's own
 * business (ownCredit.ts); line 2 adds the stated K-1 credits and line 3 last
 * year's carryover (creditUsed.ts). Line 5a is the credit Schedule P (540)
 * Section A2 lets the return use; line 6 carries the rest. Worksheet 1 ("Do
 * not attach to form FTB 3831. Keep for your records") is filled for the
 * preparer's record (QUESTIONS.md).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import {
  isRdpFiling,
  RDP_PARTNER_CALIFORNIA_AMOUNTS,
  withRdpPartnerGaps,
} from "../schedule-rdp/rdpFiling.js";
import { homelessHiringCreditUsed, homelessHiringLines, type Info } from "./creditUsed.js";
import type { Form3831FilingInfo } from "./filingInfo.js";
import { header } from "./header.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  carryoverToFutureYears,
} from "./lines.js";
import type { Form3831 } from "./types.js";
import { worksheet } from "./worksheet.js";

type Form = FormAccessor<Form3831>;
type Bindings = Partial<{ [K in keyof Form3831]: BindingFn<Form3831, Form3831FilingInfo, K> }>;
type Value = number | Unsupported | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;
const read = (form: Form) => (fieldId: string) => form[fieldId];
const files = (info: Form3831FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/* Line 5a: 0 with nothing available; else Schedule P (540) Section A2 column (b). */
function line5a(form: Form, info: Form3831FilingInfo): Value {
  const lines = homelessHiringLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line4)) return lines.line4;
  if (lines.line4 <= 0) return 0;
  return homelessHiringCreditUsed(read(form), info as Info);
}

const OVER_LIMIT = unsupported(
  "Line 5c: Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election can apply; the engine does not figure them.",
);
const NOT_FORM_540 = unsupported(
  "Line 5c is figured only against Form 540 line 35; a Form 540NR, fiduciary or entity return is not in the engine for this credit.",
);

/*
 * Line 5c: the credit "disallowed due to the $5,000,000 credit limitation"
 * and elected refundable on FTB 3870; "Do not include credit limited by your
 * tax" (ca-3831-form-2025::sec::line-5c::b01). With Form 540 line 35 at
 * $5,000,000 or less nothing is disallowed and the line is 0; above it the
 * engine does not figure the limit.
 */
function line5c(form: Form, info: Form3831FilingInfo): Value {
  const lines = homelessHiringLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line4)) return lines.line4;
  if (lines.line4 <= 0) return 0;
  if (files(info, "form-540nr") || !files(info, "form-540")) return NOT_FORM_540;
  const line35 = numberOrBlank(form["form-540.line.35_total_tax_after_credits"]);
  if (line35 === undefined) return undefined;
  return line35 > BUSINESS_CREDIT_LIMIT ? OVER_LIMIT : 0;
}

/*
 * Line 6: line 4 less lines 5a, 5b and 5c. "Credit limited by your tax
 * liability ... can, however, be carried over for future years. Include any
 * such amounts here" (ca-3831-form-2025::sec::line-6::b01).
 */
function line6(form: Form, info: Form3831FilingInfo): Value {
  const lines = homelessHiringLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line4)) return lines.line4;
  const claimed = line5a(form, info);
  const refundable = line5c(form, info);
  if (isGap(claimed) || claimed === undefined) return claimed;
  if (isGap(refundable) || refundable === undefined) return refundable;
  return carryoverToFutureYears(lines.line4, claimed, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, refundable);
}

const partI: Bindings = {
  /*
   * Question A. "Investors of pass-through entities, check the 'No' box for
   * Question A and start on line 2"
   * (ca-3831-form-2025::sec::specific-line-instructions::b01):
   * "No" with no business of the taxpayer's own (ownCredit.ts for a business).
   */
  "0.header.a_tentative_credit_reservation": (_, info) => {
    if (isRdpFiling(info)) return unsupported(RDP_PARTNER_CALIFORNIA_AMOUNTS);
    const lines = homelessHiringLines(info);
    if (lines === undefined) return undefined;
    return lines.own?.gap ?? lines.own?.lineA ?? "no";
  },
  // Line 1: Worksheet 1 line 2 (::line-1::b01); blank when Question A stops the form.
  "0.line.1_credit_from_worksheet_1": (_, info) => {
    const own = homelessHiringLines(info)?.own;
    return own?.gap ?? own?.line1;
  },
  // Line 2: the K-1 credits (::line-2::b01); blank with none.
  "0.line.2_pass_through_credit_k1": (_, info) => homelessHiringLines(info)?.line2,
  // Line 3: "the credit amount from the 2024 form FTB 3831, line 6" (::line-3::b01).
  "0.line.3_credit_carryover_prior_year": (_, info) => homelessHiringLines(info)?.line3,
  // Line 4: "Add line 1 through line 3" (the form).
  "0.line.4_total_available_credit": (_, info) => homelessHiringLines(info)?.line4,
  "0.line.5a_credit_claimed": line5a,
  // "If you are not a corporation, enter -0-" (the form; ::line-5b::b01).
  "0.line.5b_total_credit_assigned": (_, info) =>
    homelessHiringLines(info) === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.5c_credit_elected_refundable": line5c,
  "0.line.6_credit_carryover_future_years": line6,
};

export function register(): void {
  defineForm<Form3831, Form3831FilingInfo>("form-3831", {
    bindings: withRdpPartnerGaps("form-3831", { ...header, ...partI, ...worksheet }),
  });
}
