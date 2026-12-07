/*
 * Schedule X rules, written by hand from ca-540-sched-x-inst-2025 (no answer
 * key: QUESTIONS.md). Part I reconciles the corrected return that this engine
 * run computes with the original return's results the taxpayer states; Part II
 * prints the stated reasons. When Schedule X files, Forms 540, 540 2EZ, and
 * 540NR check their AMENDED box, carry Schedule X line 11 to direct deposit,
 * and clear estimated-tax application on Form 540 line 98 / Form 540NR line 102.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import {
  CA_AMENDED_RETURN_REASONS,
  type CaAmendedReturnFactValue,
  type CaAmendedReturnReason,
} from "../../../facts/index.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { atLeast, numberOrBlank, roundDollars, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { SSN } from "../../../values.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { ScheduleXFilingInfo } from "./filingInfo.js";
import {
  EXPLANATION_CHARACTER_LIMIT,
  figurePartI,
  type CorrectedResult,
  type PartI,
} from "./lines.js";
import type { ScheduleX } from "./types.js";

type Form = FormAccessor<ScheduleX>;
type Info = ScheduleXFilingInfo;
type Bindings = Partial<{ [K in keyof ScheduleX]: BindingFn<ScheduleX, Info, K> }>;

/*
 * The corrected return's lines that Part I names, for each return Schedule X
 * attaches to (ca-540-sched-x-inst-2025::sec::purpose::b01). Line 1, "the
 * amount you owe": the line the return calls "Amount you owe". Line 4, "the
 * refund": the lines the instructions complete the amended return through
 * before Schedule X, "Amended Form 540 2EZ through line 36, Amended Form 540
 * through line 115, Amended Form 540NR through line 125"
 * (ca-540-sched-x-inst-2025::sec::line-11-refund::b01). One return files:
 * Form 540NR, else Form 540 2EZ, else Form 540 (state/ca/540-2ez/mustFile.ts).
 *
 * DECISION (2026-11-29, by the author, schedule-x-1): line 1 reads Form 540
 * line 111 ("Amount you owe"), not line 114 ("Total amount due", which adds
 * line 112's interest and penalties and line 113's estimated tax penalty,
 * ca-540-inst-2025::sec::line-114-total-amount-due::b01). Schedule X: "Enter
 * the amount you owe from your amended tax return"
 * (ca-540-sched-x-inst-2025::sec::line-1-amount-you-owe::b01). Its line 5 takes
 * no "payments of interest or penalties" (::line-5-tax-paid-with-original-tax-return::b01)
 * and line 8 holds them on their own (::line-8a-penalties::b01), so line 1
 * holds tax only. The same reading for Form 540NR line 121 and 540 2EZ line 35.
 */
const CORRECTED_RETURNS = [
  {
    formId: "form-540nr",
    owe: "form-540nr.4.line.121_amount_you_owe",
    refund: "form-540nr.4.line.125_refund_or_no_amount_due",
  },
  {
    formId: "form-540-2ez",
    owe: "form-540-2ez.3.line.35_amount_you_owe",
    refund: "form-540-2ez.3.line.36_refund_or_no_amount_due",
  },
  {
    formId: "form-540",
    owe: "form-540.line.111_amount_you_owe",
    refund: "form-540.line.115_refund_or_no_amount_due",
  },
] as const;

const NO_CORRECTED_RETURN = unsupported(
  "Schedule X attaches to an amended Form 540, 540 2EZ or 540NR (ca-540-sched-x-inst-2025::sec::purpose::b01), and no California return files on this return.",
);
const PENALTY_STATEMENT = unsupported(
  "Line 8a needs an attached statement for each penalty: its type, the code section and how it was computed (ca-540-sched-x-inst-2025::sec::line-8a-penalties::b01). The engine writes no statements.",
);
const PENALTIES_WITH_REFUND = unsupported(
  "Penalties and interest go on line 8 only with a payment of additional tax on line 7 (ca-540-sched-x-inst-2025::sec::line-8a-penalties::b01, ::line-8b-interest::b01); with no line 7 the form has no line that takes them.",
);
const LONG_EXPLANATION = unsupported(
  `The explanation is longer than the ${EXPLANATION_CHARACTER_LIMIT} characters the box holds; the rest goes on "a separate sheet that includes your name and SSN or ITIN" (the form face), which the engine does not write.`,
);

/* The corrected return's result; undefined while it waits. */
function correctedResult(form: Form, info: Info): CorrectedResult | Unsupported | undefined {
  const corrected = CORRECTED_RETURNS.find(({ formId }) => info.mustFile?.[formId]?.value === true);
  if (corrected === undefined) return NO_CORRECTED_RETURN;
  const owed = numberOrBlank(form[corrected.owe]);
  const refund = numberOrBlank(form[corrected.refund]);
  if (owed === undefined && refund === undefined) return undefined;
  return { amountOwed: atLeast(0, owed), refund: atLeast(0, refund) };
}

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && (value as Unsupported).unsupported === true;

/* Part I; undefined while the corrected return or the original-return answers wait. */
function partI(form: Form, info: Info): PartI | Unsupported | undefined {
  const corrected = correctedResult(form, info);
  if (corrected === undefined || isGap(corrected)) return corrected;
  const original = info.caAmendedReturn;
  return original === undefined ? undefined : figurePartI(corrected, original);
}

/* A Part I line: blank when 0 for the lines the form prints "if any" amounts on. */
const line =
  (pick: (lines: PartI) => number | undefined, blankWhenZero = false) =>
  (form: Form, info: Info) => {
    const lines = partI(form, info);
    if (lines === undefined || isGap(lines)) return lines;
    const value = pick(lines);
    return blankWhenZero && value === 0 ? undefined : value;
  };

/*
 * Line 8a: the penalties included with the payment, a named gap (the statement)
 * when above 0. Line 8b: "If you owe additional tax (line 7) and are including
 * interest with your payment, enter the interest"; none stated: blank, "the FTB
 * will figure the interest and bill you for it" (::line-8b-interest::b01).
 */
function line8(form: Form, info: Info, which: "penalties" | "interest") {
  const lines = partI(form, info);
  if (lines === undefined || isGap(lines)) return lines;
  const original = info.caAmendedReturn as CaAmendedReturnFactValue;
  const stated = roundDollars(
    which === "penalties" ? original.penaltiesIncluded : original.interestIncluded,
  );
  if (stated === undefined || stated <= 0) return undefined;
  if (lines.line7 === undefined) return PENALTIES_WITH_REFUND;
  return which === "penalties" ? PENALTY_STATEMENT : stated;
}

/* Line 8c: "Enter the total of line 8a and line 8b" (::line-8c-total-penalties-and-interest::b01). */
function line8c(form: Form, info: Info) {
  const penalties = line8(form, info, "penalties");
  const interest = line8(form, info, "interest");
  if (isGap(penalties)) return penalties;
  if (isGap(interest)) return interest;
  return sumOrBlank(penalties, interest);
}

function partIBindings(): Bindings {
  return {
    "0.part1.1_amount_owed_amended_return": line((lines) => lines.line1, true),
    "0.part1.2_overpaid_tax_original_return": line((lines) => lines.line2, true),
    "0.part1.3_add_lines_1_and_2": line((lines) => lines.line3),
    "0.part1.4_refund_amended_return": line((lines) => lines.line4, true),
    "0.part1.5_tax_paid_original_return": line((lines) => lines.line5, true),
    "0.part1.6_add_lines_4_and_5": line((lines) => lines.line6),
    "0.part1.7_amount_you_owe": line((lines) => lines.line7),
    "0.part1.8a_penalties": (form, info) => line8(form, info, "penalties"),
    "0.part1.8b_interest": (form, info) => line8(form, info, "interest"),
    "0.part1.8c_total_penalties_interest": line8c,
    "0.part1.9_refund_subtotal": line((lines) => lines.line9),
    "0.part1.10_applied_to_2026_estimated_tax": line((lines) => lines.line10),
    "0.part1.11_refund": line((lines) => lines.line11),
  };
}

/* Part II line 1, each box by its letter. */
const REASON_FIELDS: Record<CaAmendedReturnReason, keyof ScheduleX> = {
  [CA_AMENDED_RETURN_REASONS.a]: "0.part2.1a_protective_claim_for_refund",
  [CA_AMENDED_RETURN_REASONS.b]: "0.part2.1b_reservation_source_income_adjustments",
  [CA_AMENDED_RETURN_REASONS.c]: "0.part2.1c_pass_through_entity_adjustments",
  [CA_AMENDED_RETURN_REASONS.d]: "0.part2.1d_federal_audit_adjustments",
  [CA_AMENDED_RETURN_REASONS.e]: "0.part2.1e_ftb_audit_contact",
  [CA_AMENDED_RETURN_REASONS.g]: "0.part2.1g_error_on_original_return",
  [CA_AMENDED_RETURN_REASONS.h]: "0.part2.1h_credit_adjustment",
  [CA_AMENDED_RETURN_REASONS.i]: "0.part2.1i_eitc_yctc_fytc",
  [CA_AMENDED_RETURN_REASONS.j]: "0.part2.1j_disaster_loss",
  [CA_AMENDED_RETURN_REASONS.k]: "0.part2.1k_military_hr_100",
  [CA_AMENDED_RETURN_REASONS.l]: "0.part2.1l_informal_claim",
  [CA_AMENDED_RETURN_REASONS.m]: "0.part2.1m_other",
};

/* A box: checked when stated, unchecked otherwise; blank while the answers wait. */
function partIIBindings(): Bindings {
  const bindings: Record<string, (form: Form, info: Info) => unknown> = {};
  for (const [reason, fieldId] of Object.entries(REASON_FIELDS)) {
    bindings[fieldId] = (_, info) => {
      const original = info.caAmendedReturn;
      if (original === undefined) return undefined;
      return (original.reasons ?? []).includes(reason as CaAmendedReturnReason);
    };
  }
  /* Line 2: "Explain each change separately and in detail" (ca-540-sched-x-inst-2025::sec::line-2::b01). */
  bindings["0.part2.2_explanation_of_changes"] = (_, info) => {
    const explanation = info.caAmendedReturn?.explanation?.trim();
    if (explanation === undefined || explanation === "") return undefined;
    return explanation.length > EXPLANATION_CHARACTER_LIMIT ? LONG_EXPLANATION : explanation;
  };
  return bindings as Bindings;
}

/* Every Schedule X binding; the unit tests evaluate them without the engine. */
export function scheduleXBindings(): Bindings {
  return {
    "0.header.name": (_, info) => namesOnCaliforniaReturn(info),
    "0.header.ssn_or_itin": (_, info) => info.taxpayerSSN,
    ...partIBindings(),
    ...partIIBindings(),
  };
}

export function register(): void {
  defineForm<ScheduleX, ScheduleXFilingInfo>("schedule-x", {
    bindings: withRdpPartnerGaps("schedule-x", scheduleXBindings()),
    formatters: {
      // The field holds 11 characters: the SSN prints dashed.
      "0.header.ssn_or_itin": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
