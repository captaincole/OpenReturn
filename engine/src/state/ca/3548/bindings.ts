/*
 * FTB 3548, Disabled Access Credit for Eligible Small Businesses, for an
 * individual on Form 540. Lines 1 to 4 figure the credit of the taxpayer's own
 * expenditures (the federal disabled access facts), line 5 adds the stated K-1
 * credits, line 6 caps the year's credit at $125, line 7 is last year's
 * carryover (lines.ts). Line 9a is the credit Schedule P (540) Section A2 lets
 * the return use (creditUsed.ts); line 10 carries the rest.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  disabledAccessCreditUsed,
  disabledAccessLines,
  passThroughCredits,
  type DisabledAccessLines,
} from "./creditUsed.js";
import type { Form3548FilingInfo } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  line10Of,
  line5Of,
  type OwnCreditLines,
} from "./lines.js";
import type { Form3548 } from "./types.js";

type Info = Form3548FilingInfo;
type Form = FormAccessor<Form3548>;
type Bindings = Partial<{ [K in keyof Form3548]: BindingFn<Form3548, Info, K> }>;
type Value = number | Unsupported | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;
const readOf = (form: Form) => (fieldId: string) => form[fieldId];

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* One of lines 1 to 8, or the gap, or undefined while an answer waits. */
const line =
  (pick: (lines: DisabledAccessLines) => number | undefined) =>
  (_: Form, info: Info): Value => {
    const lines = disabledAccessLines(info);
    return lines === undefined || isGap(lines) ? lines : pick(lines);
  };

/* One of lines 1 to 4: they wait only on the own expenditures, not on lines 5 and 7. */
const ownLine =
  (pick: (lines: OwnCreditLines) => number) =>
  (_: Form, info: Info): Value => {
    const form = info.form3548;
    if (form?.gap !== undefined) return unsupported(form.gap);
    return form?.own === undefined ? undefined : pick(form.own);
  };

/* Line 9a: 0 with nothing available; else Schedule P (540) Section A2 column (b). */
function line9a(form: Form, info: Info): Value {
  const lines = disabledAccessLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line8 <= 0) return 0;
  return disabledAccessCreditUsed(readOf(form), info);
}

const OVER_LIMIT = unsupported(
  "Line 9c: Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election can apply; the engine does not figure them.",
);
const NOT_FORM_540 = unsupported(
  "Line 9c is figured only against Form 540 line 35; a Form 540NR, fiduciary or entity return is not in the engine for this credit.",
);

/*
 * Line 9c: the credit "disallowed due to the $5,000,000 credit limitation"
 * and elected refundable on FTB 3870; "Do not include credit limited by your
 * tax" (ca-3548-form-2025::sec::line-9c::b01). Business credits cannot reduce
 * a net tax of $5,000,000 or less by more than $5,000,000, so with Form 540
 * line 35 at most that nothing is disallowed and the line is 0; above it the
 * engine does not figure the limit.
 */
function line9c(form: Form, info: Info): Value {
  const lines = disabledAccessLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line8 <= 0) return 0;
  if (files(info, "form-540nr") || !files(info, "form-540")) return NOT_FORM_540;
  const line35 = numberOrBlank(form["form-540.line.35_total_tax_after_credits"]);
  if (line35 === undefined) return undefined;
  return line35 > BUSINESS_CREDIT_LIMIT ? OVER_LIMIT : 0;
}

/* Line 10: line 8 less lines 9a, 9b and 9c. */
function line10(form: Form, info: Info): Value {
  const lines = disabledAccessLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  const claimed = line9a(form, info);
  const refundable = line9c(form, info);
  if (typeof claimed !== "number") return claimed;
  if (typeof refundable !== "number") return refundable;
  return line10Of(lines.line8, claimed, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, refundable);
}

const lines: Bindings = {
  // Line 1: "the total eligible access expenditures paid or incurred during the current taxable year" (ca-3548-form-2025::sec::line-1::b01).
  "0.line.1_eligible_access_expenditures": ownLine((own) => own.line1),
  "0.line.3_smaller_of_line_1_or_2": ownLine((own) => own.line3),
  "0.line.4_current_year_credit": ownLine((own) => own.line4),
  /*
   * Line 5: the K-1 credits, added (ca-3548-form-2025::sec::line-5-pass-through-disabled-access-credit::b01).
   * It does not wait on the own expenditures; blank with no K-1 credit.
   */
  "0.line.5_pass_through_credit_k1": (_, info) => {
    const credits = passThroughCredits(info);
    if (info.form3548 === undefined || credits === undefined) return undefined;
    return credits.length > 0 ? line5Of(credits) : undefined;
  },
  "0.line.6_total_current_year_credit": line((figures) => figures.line6),
  "0.line.7_credit_carryover_prior_year": line((figures) => figures.line7),
  "0.line.8_total_available_credit": line((figures) => figures.line8),
  "0.line.9a_credit_claimed": line9a,
  // "If you are not a corporation, enter 0" (the form; ca-3548-form-2025::sec::line-9b::b01).
  "0.line.9b_total_credit_assigned": (_, info) =>
    info.form3548 === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.9c_credit_elected_refundable": line9c,
  "0.line.10_credit_carryover_future_years": line10,
};

/*
 * The header: the names on the return and the taxpayer's number; an
 * individual files with an SSN or ITIN, and the Secretary of State file number
 * is an LLC's or a corporation's, so it is blank. The facility is the business
 * that paid the expenditures, at its Schedule C line E address; a business with
 * no address of its own is run from the home ("If you conducted the business
 * from your home ... you don't have to complete this line",
 * irs-1040sc-inst-2025::sec::line-e::b01), so the home address is the
 * facility. With only K-1 credits the facility is the entity's: blank.
 */
const facility = (info: Info) => {
  const form = info.form3548;
  if (form === undefined || !form.hasOwnExpenditures) return undefined;
  if (form.facility !== undefined) return form.facility;
  return {
    street: info.homeAddressLine1,
    city: info.homeAddressCity,
    state: info.homeAddressState,
    zip: info.homeAddressZip,
  };
};

const header: Bindings = {
  "0.header.id_number_type": (_, info) => (info.form3548 ? "ssn_or_itin" : undefined),
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
  "0.header.facility_address": (_, info) => facility(info)?.street,
  "0.header.facility_city": (_, info) => facility(info)?.city,
  "0.header.facility_state": (_, info) => facility(info)?.state,
  "0.header.facility_zip": (_, info) => facility(info)?.zip,
};

export function register(): void {
  defineForm<Form3548, Form3548FilingInfo>("form-3548", {
    bindings: withRdpPartnerGaps("form-3548", { ...header, ...lines }),
  });
}
