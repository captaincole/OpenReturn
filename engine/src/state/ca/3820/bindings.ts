/*
 * FTB 3820, High-Road Cannabis Tax Credit. "Complete a separate form FTB 3820
 * for the credit generated and for each Schedule K-1 with credit received from
 * a PTE" (ca-3820-inst-2025::sec::specific-line-instructions::b01): the
 * business's own form is the first copy, then one copy for each K-1
 * (copies.ts). Part I items A to E name the license and the TCR; Part II
 * lines 1 to 6 figure the credit on the business's own expenditures, line 7
 * takes a K-1's credit, and lines 8 to 11 carry and claim it (lines.ts,
 * creditUsed.ts).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { SSN } from "../../../values.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { formOnCopy, type FormOnCopy } from "./copies.js";
import {
  highRoadClaimedByForm,
  highRoadCreditOffered,
  highRoadFormLines,
  type HighRoadFormLines,
} from "./creditUsed.js";
import type { Form3820FilingInfo } from "./filingInfo.js";
import { ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, line11 } from "./lines.js";
import type { Form3820 } from "./types.js";

type Info = Form3820FilingInfo;
type Form = FormAccessor<Form3820>;
type Bindings = Partial<{ [K in keyof Form3820]: BindingFn<Form3820, Info, K> }>;
type Value = string | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const read = (form: Form) => (fieldId: string) => form[fieldId];
const copyIndex = (info: Info) => info.form3820CopyIndex ?? 0;

/*
 * Part I. "All qualified taxpayers conducting a licensed commercial cannabis
 * business should complete Item A through Item E. Shareholders,
 * beneficiaries, partners or members that received HRCTC from a PTE,
 * complete Items C and E; do not complete Items A, B, and D"
 * (ca-3820-inst-2025::sec::part-i-licensee-information::b01, ::b02). On a
 * K-1's form, item C is the entity's license number and item E its TCR
 * confirmation number, from the statement attached to the K-1 (::b02, ::b03).
 */
const item =
  (own: (form: NonNullable<Info["highRoadOwn"]>) => Value, k1?: (form: FormOnCopy) => Value) =>
  (_: Form, info: Info): Value => {
    const copy = formOnCopy(info, copyIndex(info));
    if (copy === undefined) return undefined;
    if (copy.kind === "own") return own(copy.form);
    return k1 === undefined ? undefined : k1(copy);
  };

const yesNo = (answer: boolean | undefined) =>
  answer === undefined ? undefined : answer ? "yes" : "no";

const partI: Bindings = {
  "0.line.a_business_name_on_license": item((own) => own.licenseName),
  "0.line.b_license_type": item((own) => own.licenseType),
  "0.line.c_license_number": item(
    (own) => own.licenseNumber,
    (copy) => (copy.kind === "pass_through" ? copy.form.licenseNumber : undefined),
  ),
  "0.line.d_obtained_tentative_credit_reservation": item((own) => yesNo(own.obtainedTcr)),
  "0.line.e_tcr_confirmation_number": item(
    (own) => own.tcrConfirmationNumber,
    (copy) => (copy.kind === "pass_through" ? copy.form.tcrConfirmationNumber : undefined),
  ),
};

/* This copy's lines 1 to 9, or the wait or gap of all of them. */
function copyLines(info: Info): HighRoadFormLines | Unsupported | undefined {
  const forms = highRoadFormLines(info);
  if (forms === undefined || isGap(forms)) return forms;
  return forms[copyIndex(info)];
}

/*
 * "If you are the qualified taxpayer, complete line 1 through line 6 and line
 * 8 through line 11. Skip line 7. If you are a shareholder, beneficiary,
 * partner, or member that received credit from a PTE, skip line 1 through line
 * 6, complete line 7 through line 11" (ca-3820-inst-2025::sec::part-ii-credit-computation::b01):
 * a line the copy skips is blank.
 */
const lineOf =
  (pick: (lines: HighRoadFormLines) => number | undefined) =>
  (_: Form, info: Info): number | Unsupported | undefined => {
    const lines = copyLines(info);
    return lines === undefined || isGap(lines) ? lines : pick(lines);
  };

/* Line 10a of this copy, or its gap; undefined while it waits. */
function claimed(form: Form, info: Info): number | Unsupported | undefined {
  const byForm = highRoadClaimedByForm(read(form), info);
  return byForm === undefined || isGap(byForm) ? byForm : byForm[copyIndex(info)];
}

/*
 * Line 10c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation. Do not include credit limited by your tax"
 * (ca-3820-inst-2025::sec::line-10c-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * With Form 540 line 35 at $5,000,000 or less the limit disallows nothing, so
 * the line is 0; above it the credit is a gap (creditUsed.ts).
 */
function refundable(form: Form, info: Info): number | Unsupported | undefined {
  const offered = highRoadCreditOffered(read(form), info);
  return typeof offered === "number" ? 0 : offered;
}

/* Line 11 (lines.ts, line11): the part the tax could not use carries over (::line-11-credit-carryover-available-for-future-years::b01). */
function carryover(form: Form, info: Info): number | Unsupported | undefined {
  const lines = copyLines(info);
  const used = claimed(form, info);
  const elected = refundable(form, info);
  for (const value of [lines, used, elected]) if (isGap(value)) return value;
  if (lines === undefined || typeof used !== "number" || typeof elected !== "number") {
    return undefined;
  }
  return line11(
    (lines as HighRoadFormLines).line9,
    used,
    ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
    elected,
  );
}

const partII: Bindings = {
  // ::line-1-total-qualified-employment-compensation-expenditures::b01: Worksheet I line 1, column (k).
  "0.line.1_qualified_employment_compensation_expenditures": lineOf((lines) => lines.line1),
  "0.line.2_safety_related_expenditures": lineOf((lines) => lines.line2),
  "0.line.3_workforce_development_training_expenditures": lineOf((lines) => lines.line3),
  "0.line.4_total_qualified_expenditures": lineOf((lines) => lines.line4),
  "0.line.5_line_4_times_25_percent": lineOf((lines) => lines.line5),
  "0.line.6_credit_amount": lineOf((lines) => lines.line6),
  // ::line-7-pass-through-credit-from-schedule-k-1-100s-541-565-or-568::b01.
  "0.line.7_pass_through_credit": lineOf((lines) => lines.line7),
  // ::line-8-credit-carryover-from-prior-year-s::b01: "the 2024 form FTB 3820, line 11".
  "0.line.8_prior_year_carryover": lineOf((lines) => lines.line8),
  "0.line.9_total_available_credit": lineOf((lines) => lines.line9),
  "0.line.10a_credit_claimed": claimed,
  // "If you are not a corporation, enter -0-" (the form).
  "0.line.10b_total_credit_assigned": () => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.10c_credit_elected_refundable_future": refundable,
  "0.line.11_carryover_to_future_years": carryover,
};

/*
 * The header: "Enter the name of the individual or business and the [SSN or
 * ITIN] ... as shown on your tax return" (::specific-line-instructions::b01).
 * An individual files with an SSN or ITIN; the Secretary of State file number
 * is for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": (_, info) =>
    info.taxpayerSSN === undefined ? undefined : "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3820, Form3820FilingInfo>("form-3820", {
    bindings: withRdpPartnerGaps("form-3820", { ...header, ...partI, ...partII }),
    formatters: {
      "0.header.id_number": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
