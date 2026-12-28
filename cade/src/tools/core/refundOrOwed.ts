import type { AnyFormField, EvaluatedForm } from "@openreturn/engine";
import { z } from "zod";

/*
 * The refund or the amount owed that generate-tax-documents reports. "balanced"
 * only when the engine figured both sides and nothing is refunded or owed;
 * "unresolved" when a line it needs is a gap or blank, so no amount is stated.
 */
export const refundOrOwedSchema = z.object({
  kind: z.enum(["refund", "owed", "balanced", "unresolved"]),
  amount: z.number().nullable(),
  appliedToNextYear: z.number(),
  reason: z.string().nullable(),
});

export type RefundOrOwed = z.infer<typeof refundOrOwedSchema>;

/* The lines one return's summary reads. */
export interface PaymentLines {
  /** The amount refunded to the taxpayer. */
  refund: string;
  /** The amount the taxpayer pays with the return. */
  owed: string;
  /** The part of the overpayment applied to next year's estimated tax. */
  applied: string;
  /** The overpayment before it is split between the refund and next year. */
  overpaid: string;
  /** A penalty taken from the overpayment before the refund, when the form has one. */
  penalty?: string;
  /** The tax and the payments it is compared with: both sides of the balance. */
  sides: readonly string[];
}

/*
 * Form 1040: line 35a is the "Amount of line 34 you want refunded to you",
 * line 36 the "Amount of line 34 you want applied to your 2026 estimated tax",
 * line 37 "the amount you owe" (irs-1040-face-2025::sec::face-page-2::b02, b03).
 */
export const FEDERAL_PAYMENT_LINES: PaymentLines = {
  refund: "form-1040.line.35a",
  owed: "form-1040.line.37",
  applied: "form-1040.line.36",
  overpaid: "form-1040.line.34",
  penalty: "form-1040.line.38",
  sides: ["form-1040.line.24", "form-1040.line.33"],
};

/*
 * Form 540: line 115 "This is your refund amount", and when the charges are
 * more than line 99, line 114 "This is your total amount due"
 * (ca-540-inst-2025::sec::line-115-refund-or-no-amount-due::b01); line 114
 * adds lines 111, 112 and 113 (::line-114-total-amount-due::b01); line 98
 * is the part applied to 2026.
 */
export const CALIFORNIA_PAYMENT_LINES: PaymentLines = {
  refund: "form-540.line.115_refund_or_no_amount_due",
  owed: "form-540.line.114_total_amount_due",
  applied: "form-540.line.98_applied_to_2026_estimated_tax",
  overpaid: "form-540.line.97_overpaid_tax",
  sides: ["form-540.line.64_total_tax", "form-540.line.95_payments_after_isr_penalty"],
};

type LineReading =
  | { kind: "number"; value: number }
  | { kind: "blank"; reason: string }
  | { kind: "gap"; reason: string };

function readLine(form: EvaluatedForm<AnyFormField>, fieldId: string): LineReading {
  const result = form.fields.find((candidate) => candidate.fieldId === fieldId)?.result;
  if (result?.ok && typeof result.value === "number")
    return { kind: "number", value: result.value };
  if (result && !result.ok && result.unsupported) {
    return { kind: "gap", reason: `${fieldId}: ${result.reason}` };
  }
  if (result && !result.ok && result.behindGap) {
    return { kind: "gap", reason: `${result.behindGap.fieldId}: ${result.behindGap.reason}` };
  }
  return { kind: "blank", reason: `${fieldId} is blank.` };
}

const unresolved = (reason: string): RefundOrOwed => ({
  kind: "unresolved",
  amount: null,
  appliedToNextYear: 0,
  reason,
});

/* Nothing overpaid and nothing owed: balanced only when the tax and the payments are figured. */
function balancedWhenFigured(form: EvaluatedForm<AnyFormField>, lines: PaymentLines) {
  const readings = lines.sides.map((fieldId) => readLine(form, fieldId));
  const firstGap = readings.find((reading) => reading.kind === "gap");
  const firstBlank = readings.find((reading) => reading.kind === "blank");
  const missing = firstGap ?? firstBlank;
  if (missing) return unresolved(missing.reason);
  return { kind: "balanced" as const, amount: 0, appliedToNextYear: 0, reason: null };
}

/*
 * "Lines 35a, 36, and 38 must equal line 34"
 * (irs-1040-inst-2025::sec::figuring-the-penalty::b01): with the whole
 * overpayment applied to next year (and the penalty), line 35a stays blank.
 */
function allAppliedForward(
  form: EvaluatedForm<AnyFormField>,
  lines: PaymentLines,
  overpaid: number,
): RefundOrOwed | undefined {
  const applied = readLine(form, lines.applied);
  if (applied.kind !== "number" || applied.value <= 0) return undefined;
  const penalty = lines.penalty ? readLine(form, lines.penalty) : undefined;
  const penaltyAmount = penalty?.kind === "number" ? penalty.value : 0;
  if (applied.value + penaltyAmount !== overpaid) return undefined;
  return { kind: "balanced", amount: 0, appliedToNextYear: applied.value, reason: null };
}

export function refundOrOwed(form: EvaluatedForm<AnyFormField>, lines: PaymentLines): RefundOrOwed {
  const owed = readLine(form, lines.owed);
  if (owed.kind === "gap") return unresolved(owed.reason);
  if (owed.kind === "number" && owed.value > 0) {
    return { kind: "owed", amount: owed.value, appliedToNextYear: 0, reason: null };
  }
  const refund = readLine(form, lines.refund);
  if (refund.kind === "gap") return unresolved(refund.reason);
  if (refund.kind === "number") {
    const applied = readLine(form, lines.applied);
    const appliedToNextYear = applied.kind === "number" ? applied.value : 0;
    const kind = refund.value > 0 ? ("refund" as const) : ("balanced" as const);
    return { kind, amount: refund.value, appliedToNextYear, reason: null };
  }
  const overpaid = readLine(form, lines.overpaid);
  if (overpaid.kind === "gap") return unresolved(overpaid.reason);
  if (overpaid.kind === "number" && overpaid.value > 0) {
    return allAppliedForward(form, lines, overpaid.value) ?? unresolved(refund.reason);
  }
  return balancedWhenFigured(form, lines);
}
