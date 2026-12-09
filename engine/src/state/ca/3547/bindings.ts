/*
 * FTB 3547, Donated Agricultural Products Transportation Credit. Lines 1 to 6
 * add the credit from the stated costs, the pass-through credits and last
 * year's carryover (lines.ts). Line 7a is the credit Schedule P (540) Section
 * A2 lets the return use (creditUsed.ts). Line 8 carries the rest forward,
 * the part the tax could not use included.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  agTransportCreditOffered,
  agTransportCreditUsed,
  agTransportLines,
  passThroughCredits,
  type Info,
} from "./creditUsed.js";
import type { Form3547FilingInfo } from "./filingInfo.js";
import { ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, line3, line8 } from "./lines.js";
import type { Form3547 } from "./types.js";

type Form = FormAccessor<Form3547>;
type Bindings = Partial<{ [K in keyof Form3547]: BindingFn<Form3547, Form3547FilingInfo, K> }>;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const read = (form: Form) => (fieldId: string) => form[fieldId];

/* Line 7a, or its gap; undefined while it waits. */
const claimed = (form: Form, info: Form3547FilingInfo) =>
  agTransportCreditUsed(read(form), info as Info);

/*
 * Line 7c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation. Do not include credit limited by your tax"
 * (ca-3547-form-2025::sec::line-7c::b01). With Form 540 line 35 at $5,000,000
 * or less the credits cannot reduce the net tax by more than $5,000,000, so
 * the limit disallows nothing and the line is 0; above it the credit is a gap
 * (creditUsed.ts).
 */
function refundable(form: Form, info: Form3547FilingInfo): number | Unsupported | undefined {
  const offered = agTransportCreditOffered(read(form), info);
  return typeof offered === "number" ? 0 : offered;
}

const lines: Bindings = {
  "0.line.1_eligible_transportation_costs": (_, info) => info.agTransportCosts,
  "0.line.2_current_year_credit": (_, info) => agTransportLines(info)?.line2,
  "0.line.3_pass_through_credit_k1": (_, info) => {
    const credits = passThroughCredits(info);
    return credits === undefined ? undefined : line3(credits);
  },
  "0.line.4_total_current_year_credit": (_, info) => agTransportLines(info)?.line4,
  "0.line.5_credit_carryover_prior_year": (_, info) => agTransportLines(info)?.line5,
  "0.line.6_total_available_credit": (_, info) => agTransportLines(info)?.line6,
  "0.line.7a_credit_claimed": (form, info) => claimed(form, info),
  // "If you are not a corporation, enter -0-" (the form; ca-3547-form-2025::sec::line-7b::b01).
  "0.line.7b_total_credit_assigned": () => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.7c_credit_elected_refundable": (form, info) => refundable(form, info),
  // "Add lines 7a, 7b, and line 7c, subtract the result from line 6" (the form; lines.ts, line8).
  "0.line.8_credit_carryover_future_years": (form, info) => {
    const available = agTransportLines(info)?.line6;
    const used = claimed(form, info);
    const elected = refundable(form, info);
    if (isGap(used)) return used;
    if (isGap(elected)) return elected;
    if (available === undefined || used === undefined || elected === undefined) return undefined;
    return line8(available, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
  },
};

/*
 * The header: the names on the return and the taxpayer's number. An
 * individual files with an SSN or ITIN; the Secretary of State file number is
 * for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3547, Form3547FilingInfo>("form-3547", {
    bindings: withRdpPartnerGaps("form-3547", { ...header, ...lines }),
  });
}
