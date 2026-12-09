/*
 * FTB 3592, College Access Tax Credit, for a Form 540 individual. The credit
 * runs for taxable years 2017 to 2027 (ca-3592-form-2025::sec::b-description::b01),
 * so a 2025 return has a current credit and a carryover. Lines 1a to 5 add
 * the CEFA certificate, the pass-through credits and last year's carryover
 * (lines.ts). Line 6a is the credit Schedule P (540) Section B2, or the tax
 * left, lets the return use (creditUsed.ts). Line 7 carries the rest.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  collegeAccessCreditAvailable,
  collegeAccessCreditUsed,
  collegeAccessLines,
  type Info,
} from "./creditUsed.js";
import type { CollegeAccessPassThroughRow } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  line7,
} from "./lines.js";
import type { Form3592 } from "./types.js";

type Form = FormAccessor<Form3592>;
type Bindings = Partial<{ [K in keyof Form3592]: BindingFn<Form3592, Info, K> }>;

const reader = (form: Form) => (fieldId: string) => form[fieldId];

/* Line 6a, or its gap; undefined while it waits. */
function claimed(form: Form, info: Info): number | Unsupported | undefined {
  const lines = collegeAccessLines(info);
  if (lines === undefined) return undefined;
  if (lines.line5 <= 0) return 0;
  return collegeAccessCreditUsed(reader(form), info);
}

/*
 * Line 6c. Below the $5,000,000 limit nothing is disallowed, so nothing is
 * elected; above it, or on a return the credit does not handle, the gap of
 * line 5's credit (creditUsed.ts).
 */
function refundable(form: Form, info: Info): number | Unsupported | undefined {
  const available = collegeAccessCreditAvailable(reader(form), info);
  if (available === undefined || isGap(available)) return available;
  return ELECTED_REFUNDABLE_UNDER_THE_LIMIT;
}

const lines: Bindings = {
  "0.line.1a_credit_issued_by_cefa": (_, info) => collegeAccessLines(info)?.line1a,
  "0.line.1b_credit_certificate_number": (_, info) =>
    info.collegeAccess?.certificate?.certificateNumber,
  "0.line.2_pass_through_credit_k1": (_, info) => collegeAccessLines(info)?.line2,
  "0.line.3_total_current_year_credit": (_, info) => collegeAccessLines(info)?.line3,
  "0.line.4_credit_carryover_prior_year": (_, info) => collegeAccessLines(info)?.line4,
  "0.line.5_total_available_credit": (_, info) => collegeAccessLines(info)?.line5,
  "0.line.6a_credit_claimed": (form, info) => claimed(form, info),
  // "If you are not a corporation, enter -0-" (the form; ca-3592-form-2025::sec::line-6b::b01).
  "0.line.6b_total_credit_assigned": () => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.6c_credit_elected_refundable": (form, info) => refundable(form, info),
  "0.line.7_credit_carryover_future_years": (form, info) => {
    const available = collegeAccessLines(info);
    const used = claimed(form, info);
    const elected = refundable(form, info);
    if (available === undefined) return undefined;
    if (typeof used !== "number") return used;
    if (typeof elected !== "number") return elected;
    return line7(available.line5, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
  },
};

/* The only entity behind the whole credit: no certificate, no carryover, one pass-through row. */
function soleEntity(info: Info): CollegeAccessPassThroughRow | undefined {
  const college = info.collegeAccess;
  if (college === undefined || college.certificate !== undefined) return undefined;
  if ((college.carryover ?? 0) > 0 || college.passThroughRows.length !== 1) return undefined;
  return college.passThroughRows[0];
}

/*
 * The header. An individual files with an SSN or ITIN; the Secretary of State
 * file number is for an LLC or a corporation, so it is blank. "Enter the name
 * of the credit owner or the name of the entity that generated the tax credit
 * ... If the name shown on the California return is the same name as the
 * credit owner, enter 'same'" (ca-3592-form-2025::sec::specific-line-instructions::b01):
 * the entity when one pass-through entity generated the whole credit, else
 * "same" (QUESTIONS.md). The owner's number boxes take a CA corporation
 * number or a FEIN, and the file number line a Secretary of State number.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
  "0.header.credit_owner_name": (_, info) =>
    info.collegeAccess === undefined ? undefined : (soleEntity(info)?.entityName ?? "same"),
  "0.header.credit_owner_id_number_type": (_, info) => {
    const type = soleEntity(info)?.entityIdType;
    return type === "fein" || type === "ca_corporation_number" ? type : undefined;
  },
  "0.header.credit_owner_id_number": (_, info) => {
    const entity = soleEntity(info);
    return entity?.entityIdType === "sos_file_number" ? undefined : entity?.entityId;
  },
  "0.header.credit_owner_sos_file_number": (_, info) => {
    const entity = soleEntity(info);
    return entity?.entityIdType === "sos_file_number" ? entity.entityId : undefined;
  },
};

export function register(): void {
  defineForm<Form3592, Info>("form-3592", {
    bindings: withRdpPartnerGaps("form-3592", { ...header, ...lines }),
  });
}
