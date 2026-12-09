/*
 * Railroad retirement (RRTA) compensation and its Additional Medicare Tax
 * withholding, from W-2 box 14 (Part III line 14, Part V line 23).
 *
 * A railroad employer reports them in box 14: "Use Form W-2, box 14, to report
 * total RRTA compensation, Tier 1, Tier 2, Medicare (excluding Additional
 * Medicare Tax), and any Additional Medicare Tax withheld for each employee
 * covered by RRTA tax. Label them “RRTA compensation,” “Tier 1 tax,” “Tier 2
 * tax,” “Medicare tax,” and “Additional Medicare Tax.”"
 * (irs-w2w3-inst-2025::sec::the-tax-cuts-and-jobs-act-of-2017-public-law::b13).
 * Box 14 is free text, so the engine reads the labels by their words.
 */

import type { RailroadEmployeeRepresentativeFactValue, W2FactValue } from "../../facts/index.js";
import { sum } from "../../money.js";

/* Words that mark a railroad employer's W-2: any box 14 label with one of them. */
const RAILROAD_LABEL_WORDS = ["RRTA", "TIER 1", "TIER 2"] as const;

/* "RRTA compensation", printed in full or shortened ("RRTA comp"). */
const RRTA_COMPENSATION_LABEL = "RRTA COMP";

/* "Additional Medicare Tax", printed in full or shortened ("Addl Medicare", "Add'l Medicare"). */
const ADDITIONAL_MEDICARE_LABELS = ["ADDITIONAL MEDICARE", "ADDL MEDICARE"] as const;

/*
 * A railroad employer must withhold Additional Medicare Tax on compensation
 * over this amount (irs-8959-inst-2025::sec::amounts-subject-to-additional::b01);
 * the same amount is the single-W-2 test of Who Must File (::who-must-file::b01).
 */
export const RAILROAD_WITHHOLDING_LIMIT = 200000;

export const MISSING_COMPENSATION_GAP =
  "A W-2 shows railroad retirement (RRTA) tax in box 14 but no entry the engine reads as “RRTA compensation”, the amount line 14 adds (irs-8959-inst-2025::sec::line-14::b01).";

export const MISSING_WITHHOLDING_GAP =
  "A W-2 shows RRTA compensation over $200,000 in box 14, on which the railroad employer must withhold Additional Medicare Tax, but no entry the engine reads as “Additional Medicare Tax”, the amount line 23 adds (irs-8959-inst-2025::sec::line-23::b01).";

/* Upper case, letters, digits and single spaces: "Add'l  Medicare" reads "ADDL MEDICARE". */
export function normalizedLabel(label: unknown): string {
  const kept = Array.from(String(label ?? "").toUpperCase())
    .filter((char) => (char >= "A" && char <= "Z") || (char >= "0" && char <= "9") || char === " ")
    .join("");
  return kept
    .split(" ")
    .filter((word) => word !== "")
    .join(" ");
}

function box14Labels(w2: W2FactValue): Array<{ label: string; amount: number }> {
  return (w2.box14 ?? []).map((entry) => ({
    label: normalizedLabel(entry.label),
    amount: entry.amount,
  }));
}

export function isRailroadW2(w2: W2FactValue): boolean {
  return box14Labels(w2).some(({ label }) =>
    RAILROAD_LABEL_WORDS.some((word) => label.includes(word)),
  );
}

const isCompensationLabel = (label: string) => label.includes(RRTA_COMPENSATION_LABEL);

const isAdditionalMedicareLabel = (label: string) =>
  ADDITIONAL_MEDICARE_LABELS.some((words) => label.includes(words));

/* One railroad W-2: its RRTA compensation and Additional Medicare Tax withheld, or the gap. */
export type RailroadW2Amounts =
  { compensation: number; additionalMedicareTax: number } | { gap: string; compensation?: number };

export function railroadAmountsOf(w2: W2FactValue): RailroadW2Amounts {
  const labels = box14Labels(w2);
  const compensationEntries = labels.filter(({ label }) => isCompensationLabel(label));
  if (compensationEntries.length === 0) return { gap: MISSING_COMPENSATION_GAP };
  const compensation = sum(...compensationEntries.map((entry) => entry.amount));
  const withholdingEntries = labels.filter(({ label }) => isAdditionalMedicareLabel(label));
  if (withholdingEntries.length === 0 && compensation > RAILROAD_WITHHOLDING_LIMIT) {
    return { gap: MISSING_WITHHOLDING_GAP, compensation };
  }
  return {
    compensation,
    additionalMedicareTax: sum(...withholdingEntries.map((entry) => entry.amount)),
  };
}

/*
 * A W-2's box 14 "RRTA compensation" for a form line that adds it to social
 * security wages (Form 4137 line 8, Schedule SE line 8a): 0 for an ordinary
 * W-2, the amount for a railroad W-2, undefined when a railroad W-2 has no
 * entry the engine reads as RRTA compensation (the line waits and the W-2 is
 * asked again). Each form applies its own cap.
 */
export function rrtaCompensationOf(w2: W2FactValue): number | undefined {
  if (!isRailroadW2(w2)) return 0;
  return railroadAmountsOf(w2).compensation;
}

/*
 * The return's railroad amounts, in dollars and cents. compensation (line 14)
 * and additionalMedicareTax (line 23) are undefined when no W-2 is a railroad
 * W-2 and no Form CT-2 was filed: "If you (and your spouse if filing a joint
 * return) didn't have RRTA compensation, skip Part III"
 * (irs-8959-inst-2025::sec::part-iii-additional-medicare-tax-on::b01).
 */
export interface RailroadTotals {
  compensation?: number;
  additionalMedicareTax?: number;
  /* Line 14 (and so Part III and line 23) cannot be read from a W-2. */
  compensationGap?: string;
  /* Line 23 cannot be read from a W-2. */
  withholdingGap?: string;
  /* Who Must File: "Your RRTA compensation on any single Form W-2 (box 14) is greater than $200,000." */
  overOneW2: boolean;
}

/*
 * Line 14: box 14 RRTA compensation of every W-2, both spouses' on a joint
 * return, plus Form CT-2 line 2 (irs-8959-inst-2025::sec::line-14::b01). Line
 * 23: box 14 Additional Medicare Tax of every W-2, plus Form CT-2 line 3
 * (::line-23::b01). Document amounts keep their cents; the binding rounds.
 */
export function railroadTotals(
  w2s: readonly W2FactValue[],
  employeeRepresentative?: RailroadEmployeeRepresentativeFactValue,
): RailroadTotals {
  const amounts = w2s.filter(isRailroadW2).map(railroadAmountsOf);
  if (amounts.length === 0 && employeeRepresentative === undefined) return { overOneW2: false };
  const gaps = amounts.flatMap((amount) => ("gap" in amount ? [amount.gap] : []));
  const compensationGap = gaps.find((gap) => gap === MISSING_COMPENSATION_GAP);
  return {
    compensation: sum(
      ...amounts.map((amount) => amount.compensation),
      employeeRepresentative?.compensation,
    ),
    additionalMedicareTax: sum(
      ...amounts.map((amount) => ("gap" in amount ? 0 : amount.additionalMedicareTax)),
      employeeRepresentative?.additionalMedicareTaxPaid,
    ),
    compensationGap,
    withholdingGap: compensationGap ?? gaps[0],
    overOneW2: amounts.some((amount) => (amount.compensation ?? 0) > RAILROAD_WITHHOLDING_LIMIT),
  };
}
