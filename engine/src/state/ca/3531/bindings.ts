/*
 * FTB 3531, California Competes Tax Credit, for a Form 540 individual: a sole
 * proprietor with a GO-Biz credit agreement, or the owner of an S
 * corporation, partnership, LLC or trust that passes the credit through. The
 * credit runs for taxable years 2014 to 2029 (ca-3531-inst-2025::sec::b-description::b01).
 * Lines 1a to 7 add the agreements, the K-1 credits and the carryovers
 * (creditUsed.ts). Line 8a is the credit Schedule P (540) Section B2, or the
 * tax left, lets the return use, spread over Part IV (partIV.ts). Line 9
 * carries the rest. Lines 10a and 10b are the recapture; line 10b goes to
 * Form 540 line 63.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { CompetesLines } from "./creditUsed.js";
import {
  competesCreditAvailable,
  competesCreditUsed,
  competesLines,
  type Info,
} from "./creditUsed.js";
import { header } from "./header.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  line9,
  totalClaimed,
} from "./lines.js";
import { part1Agreements, passThroughAgreementNumber } from "./partI.js";
import { filledPartIVRows, partIVRowAt, partIVRows, type PartIVFilledRow } from "./partIV.js";
import type { Form3531 } from "./types.js";

type Form = FormAccessor<Form3531>;
type Bindings = Partial<{ [K in keyof Form3531]: BindingFn<Form3531, Info, K> }>;

const reader = (form: Form) => (fieldId: string) => form[fieldId];

/* One of lines 1a to 7, or the gap of the lines; undefined while they wait. */
const fromLines =
  (pick: (lines: CompetesLines) => number | undefined) =>
  (_: Form, info: Info): number | Unsupported | undefined => {
    const lines = competesLines(info);
    if (lines === undefined || isGap(lines)) return lines;
    return pick(lines);
  };

/* Line 8a, or its gap; undefined while it waits. */
function claimed(form: Form, info: Info): number | Unsupported | undefined {
  const lines = competesLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line7 <= 0) return 0;
  return competesCreditUsed(reader(form), info);
}

/*
 * Line 8c. Below the $5,000,000 limit nothing is disallowed, so nothing is
 * elected; above it, or on a return the credit does not handle, the gap of
 * line 7's credit (creditUsed.ts).
 */
function refundable(form: Form, info: Info): number | Unsupported | undefined {
  const available = competesCreditAvailable(reader(form), info);
  if (available === undefined || isGap(available)) return available;
  return ELECTED_REFUNDABLE_UNDER_THE_LIMIT;
}

function carryoverForward(form: Form, info: Info): number | Unsupported | undefined {
  const lines = competesLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  const used = claimed(form, info);
  if (typeof used !== "number") return used;
  const elected = refundable(form, info);
  if (typeof elected !== "number") return elected;
  return line9(lines.line7, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
}

/* The Part IV rows with columns (d) and (e); a gap; undefined while they wait. */
function filledRows(form: Form, info: Info): PartIVFilledRow[] | Unsupported | undefined {
  const used = claimed(form, info);
  if (typeof used !== "number") return used;
  const rows = partIVRows(info);
  if (rows === undefined) return undefined;
  // Column (e) leaves out credit elected refundable (the form's note); line 8c is 0 or a gap.
  const elected = refundable(form, info);
  if (typeof elected !== "number") return elected;
  return filledPartIVRows(rows, used);
}

const rowField =
  (index: number, pick: (row: PartIVFilledRow) => string | number) => (form: Form, info: Info) => {
    const rows = filledRows(form, info);
    if (rows === undefined || isGap(rows)) return rows;
    const row = partIVRowAt(rows, index);
    if (row === undefined || isGap(row)) return row;
    return pick(row);
  };

function partIVBindings(): Bindings {
  const bindings: Record<string, BindingFn<Form3531, Info, keyof Form3531>> = {};
  for (let index = 0; index < 6; index += 1) {
    const key = (column: string) => `0.line.11_row${index + 1}_${column}`;
    bindings[key("agreement_number_col_a")] = rowField(index, (row) => row.agreementNumber);
    bindings[key("year_credit_earned_col_b")] = rowField(index, (row) => `${row.yearEarned}`);
    bindings[key("credit_available_col_c")] = rowField(index, (row) => row.available);
    bindings[key("credit_claimed_col_d")] = rowField(index, (row) => row.claimed);
    bindings[key("credit_carryover_col_e")] = rowField(index, (row) => row.carryover);
  }
  return bindings as Bindings;
}

/* Part III: blank with no recapture; "enter the credit amount recaptured" (::line-10a-credit-recapture::b01). */
const recaptured = (info: Info) => {
  const recapture = info.competes?.recapture;
  return recapture !== undefined && recapture.recaptured > 0 ? recapture : undefined;
};

const lines: Bindings = {
  ...part1Agreements(),
  "0.line.2_total_credit_earned": fromLines((each) => each.line2),
  "0.line.3_credit_amount_from_part1": fromLines((each) => each.line3),
  "0.line.4a_pass_through_credit_k1": fromLines((each) => each.line4a),
  "0.line.4b_pass_through_agreement_number": (_, info) => passThroughAgreementNumber(info),
  "0.line.5a_current_year_credit": fromLines((each) => each.line5a),
  // "S Corporations enter 1/3 of the amount of line 5a" (the form): an individual leaves it blank.
  "0.line.5b_s_corporation_one_third": () => undefined,
  "0.line.6_credit_carryover_prior_year": fromLines((each) => each.line6),
  "0.line.7_total_available_credit": fromLines((each) => each.line7),
  "0.line.8a_credit_claimed": (form, info) => claimed(form, info),
  // "If you are not a corporation, enter -0-" (the form; ::line-8b-total-credit-assigned::b01).
  "0.line.8b_total_credit_assigned": () => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.8c_credit_elected_refundable": (form, info) => refundable(form, info),
  "0.line.9_credit_carryover_future_years": (form, info) => carryoverForward(form, info),
  "0.line.10a_credit_recapture": (_, info) => recaptured(info)?.recaptured,
  // "Determine the amount of line 10a used on prior tax returns" (::line-10b-amount-of-previously-used-recaptured-credit::b01).
  "0.line.10b_previously_used_recaptured_credit": (_, info) => recaptured(info)?.previouslyUsed,
  ...partIVBindings(),
  "0.line.11_total_credit_claimed_col_d": (form, info) => {
    const rows = filledRows(form, info);
    if (rows === undefined || isGap(rows)) return rows;
    return totalClaimed(rows.map((row) => row.claimed));
  },
};

export function register(): void {
  defineForm<Form3531, Info>("form-3531", {
    bindings: withRdpPartnerGaps("form-3531", {
      ...header,
      "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
      ...lines,
    }),
  });
}
