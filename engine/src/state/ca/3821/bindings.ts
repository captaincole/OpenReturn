/*
 * FTB 3821, Cannabis Equity Tax Credit, for an individual on Form 540: one
 * form for the taxpayer's own license and one for each Schedule K-1
 * (spec.ts). Part I and lines 1 to 4 come from the form's facts (lines.ts);
 * line 5a is the form's share of the code 247 credit Schedule P (540)
 * Section A2 lets the return use (creditUsed.ts); line 6 carries the rest.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  cannabisEquityClaimedOnForm,
  cannabisEquityDisallowedByLimit,
  linesOfForm,
} from "./creditUsed.js";
import type { CannabisEquityForm, Form3821FilingInfo } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  line6Of,
  type FormLines,
} from "./lines.js";
import type { Form3821 } from "./types.js";

type Info = Form3821FilingInfo;
type Form = FormAccessor<Form3821>;
type Bindings = Partial<{ [K in keyof Form3821]: BindingFn<Form3821, Info, K> }>;
type Value = number | Unsupported | undefined;

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;
const copyIndex = (info: Info) => info.form3821CopyIndex ?? 0;
const formOf = (info: Info): CannabisEquityForm | undefined =>
  (info.cannabisEquityForms ?? [])[copyIndex(info)];
const readOf = (form: Form) => (fieldId: string) => form[fieldId];

/* One of lines 1 to 4 of this copy, or undefined while an answer waits. */
const line =
  (pick: (lines: FormLines) => number | undefined) =>
  (_: Form, info: Info): Value => {
    const form = formOf(info);
    const lines = form === undefined ? undefined : linesOfForm(form);
    return lines === undefined ? undefined : pick(lines);
  };

/* Line 5a: this form's share of the Schedule P (540) column (b) of code 247. */
function line5a(form: Form, info: Info): Value {
  if (formOf(info) === undefined) return undefined;
  return cannabisEquityClaimedOnForm(readOf(form), info, copyIndex(info));
}

const OVER_LIMIT = unsupported(
  "Line 5c: Schedule P (540) disallowed part of code 247 under the $5,000,000 business credit limitation, so the FTB 3870 refundable election (ca-3821-inst-2025::sec::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply; the engine does not figure the election on FTB 3821.",
);
const NOT_FORM_540 = unsupported(
  "Line 5c is figured only against Form 540 line 35; a Form 540NR, fiduciary or entity return is not in the engine for this credit.",
);

/*
 * Line 5c: the credit "disallowed due to the $5,000,000 credit limitation"
 * and elected refundable on FTB 3870; "Do not include credit limited by your
 * tax" (ca-3821-inst-2025::sec::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * Business credits cannot reduce a net tax of $5,000,000 or less by more than
 * $5,000,000, so Form 540 line 35 at most that—or a Schedule P (540) row
 * where the cap did not disallow any code 247 credit—gives 0; only when
 * Schedule P disallows part of code 247 under the cap is line 5c a gap.
 */
function line5c(form: Form, info: Info): Value {
  const line4 = line((figures) => figures.line4)(form, info);
  if (typeof line4 !== "number") return line4;
  if (line4 <= 0) return 0;
  if (files(info, "form-540nr") || !files(info, "form-540")) return NOT_FORM_540;
  const line35 = numberOrBlank(form["form-540.line.35_total_tax_after_credits"]);
  if (line35 === undefined) return undefined;
  if (line35 <= BUSINESS_CREDIT_LIMIT) return 0;
  const disallowed = cannabisEquityDisallowedByLimit(readOf(form), info);
  if (typeof disallowed !== "number") return disallowed;
  return disallowed > 0 ? OVER_LIMIT : 0;
}

/* Line 6: line 4 less lines 5a, 5b and 5c. */
function line6(form: Form, info: Info): Value {
  const line4 = line((figures) => figures.line4)(form, info);
  if (typeof line4 !== "number") return line4;
  const claimed = line5a(form, info);
  const refundable = line5c(form, info);
  if (typeof claimed !== "number") return claimed;
  if (typeof refundable !== "number") return refundable;
  return line6Of(line4, claimed, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, refundable);
}

const lines: Bindings = {
  /*
   * "Complete line 1 or line 2 but not both"
   * (ca-3821-inst-2025::sec::part-ii-credit-computation::b01): line 1 on the
   * own form, line 2 on a K-1's form; the other stays blank.
   */
  "0.line.1_credit_amount": line((figures) => figures.line1),
  "0.line.2_pass_through_credit_k1": line((figures) => figures.line2),
  "0.line.3_credit_carryover_prior_year": line((figures) => figures.line3),
  "0.line.4_total_available_credit": line((figures) => figures.line4),
  "0.line.5a_credit_claimed": line5a,
  // "If you are not a corporation, enter -0-" (the form; ca-3821-inst-2025::sec::line-5b-total-credit-assigned::b01).
  "0.line.5b_total_credit_assigned": (_, info) =>
    formOf(info) === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.5c_credit_elected_refundable": line5c,
  "0.line.6_credit_carryover_future_years": line6,
};

/*
 * The header: "Enter the name of the individual or business and the social
 * security number (SSN) ... or the California Secretary of State (SOS) file
 * number as shown on your tax return"
 * (ca-3821-inst-2025::sec::specific-line-instructions::b01). An individual
 * files with an SSN or ITIN; the SOS file number is an LLC's or a
 * corporation's, so it is blank. Part I: the licensee's name and license
 * number, the taxpayer's or the entity's (::part-i-licensee-information::b01).
 */
const header: Bindings = {
  "0.header.id_number_type": (_, info) => (formOf(info) ? "ssn_or_itin" : undefined),
  "0.header.id_number": (_, info) => (formOf(info) ? info.taxpayerSSN : undefined),
  "0.header.name_on_return": (_, info) =>
    formOf(info) ? namesOnCaliforniaReturn(info) : undefined,
  "0.header.sos_file_number": () => undefined,
  "0.line.a_business_name_on_license": (_, info) => formOf(info)?.licenseeName,
  "0.line.b_dcc_license_number": (_, info) => formOf(info)?.licenseNumber,
};

export function register(): void {
  defineForm<Form3821, Form3821FilingInfo>("form-3821", {
    bindings: withRdpPartnerGaps("form-3821", { ...header, ...lines }),
  });
}
