/*
 * 2025 Schedule D Instructions — Capital Loss Carryover Worksheet (lines 1–13)
 * (irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01–b03).
 *
 * Computes short-term (line 8 → 2025 Schedule D line 6) and long-term (line 13
 * → 2025 Schedule D line 14) capital loss carryovers from 2024 Form 1040 line 15
 * and 2024 Schedule D lines 7, 15, 16, and 21. When the uploaded 2024 return
 * also printed a preparer's Capital Loss Carryover Worksheet, cross-checks both
 * and flags any discrepancy.
 */

import type { PriorYearForm1040FactValue, PriorYearScheduleDFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

export interface CapitalLossCarryoverResult {
  shortTerm: number;
  longTerm: number;
  source: "computed" | "printed" | "verified" | "none";
  warning?: string;
}

function runWorksheetLines(
  taxableIncome2024: number,
  lossDeducted2024: number,
  netShortTerm2024: number,
  netLongTerm2024: number,
): { shortTerm: number; longTerm: number } {
  const line1 = roundDollars(taxableIncome2024);
  const line2 = roundDollars(Math.abs(lossDeducted2024));
  const line3 = atLeast(0, sum(line1, line2));
  const line4 = Math.min(line2, line3);

  const line5 = netShortTerm2024 < 0 ? roundDollars(Math.abs(netShortTerm2024)) : 0;
  const line6 = netLongTerm2024 > 0 ? roundDollars(netLongTerm2024) : 0;
  const line7 = sum(line4, line6);
  const shortTerm = line5 > 0 ? atLeast(0, line5 - line7) : 0;

  if (netLongTerm2024 >= 0) return { shortTerm, longTerm: 0 };
  const line9 = roundDollars(Math.abs(netLongTerm2024));
  const line10 = netShortTerm2024 > 0 ? roundDollars(netShortTerm2024) : 0;
  const line11 = atLeast(0, line4 - line5);
  const line12 = sum(line10, line11);
  const longTerm = atLeast(0, line9 - line12);
  return { shortTerm, longTerm };
}

function reconcileWithPrinted(
  computed: { shortTerm: number; longTerm: number },
  printed: { shortTerm?: number; longTerm?: number },
): CapitalLossCarryoverResult {
  const printedSt = roundDollars(printed.shortTerm ?? 0);
  const printedLt = roundDollars(printed.longTerm ?? 0);
  if (printedSt === computed.shortTerm && printedLt === computed.longTerm) {
    return { shortTerm: printedSt, longTerm: printedLt, source: "verified" };
  }
  return {
    shortTerm: printedSt,
    longTerm: printedLt,
    source: "printed",
    warning:
      `2024 Capital Loss Carryover Worksheet printed ST $${printedSt} / LT $${printedLt}, ` +
      `but 2024 Form 1040 + Schedule D lines compute ST $${computed.shortTerm} / LT $${computed.longTerm}. ` +
      `Using the printed worksheet (negative 2024 taxable income can explain the difference); verify with the taxpayer.`,
  };
}

export function computeCapitalLossCarryoverFrom2024(
  form1040: PriorYearForm1040FactValue | undefined,
  scheduleD: PriorYearScheduleDFactValue | undefined,
): CapitalLossCarryoverResult {
  if (!scheduleD) return { shortTerm: 0, longTerm: 0, source: "none" };
  const printed = scheduleD.printedCarryover;
  const line21 = scheduleD.line21 ?? 0;
  const line16 = scheduleD.line16;

  /* Worksheet precondition: line 21 is a loss and either line 16 is a larger loss or taxable income < 0. */
  const hasCarryoverCandidate =
    line21 < 0 && ((line16 !== undefined && line16 < line21) || (form1040?.lines.line15 ?? 0) < 0);

  if (!hasCarryoverCandidate) {
    if (printed && ((printed.shortTerm ?? 0) > 0 || (printed.longTerm ?? 0) > 0)) {
      return {
        shortTerm: roundDollars(printed.shortTerm ?? 0),
        longTerm: roundDollars(printed.longTerm ?? 0),
        source: "printed",
      };
    }
    return { shortTerm: 0, longTerm: 0, source: "none" };
  }

  const taxableIncome = form1040?.lines.line15;
  if (taxableIncome === undefined) {
    if (printed) {
      return {
        shortTerm: roundDollars(printed.shortTerm ?? 0),
        longTerm: roundDollars(printed.longTerm ?? 0),
        source: "printed",
      };
    }
    return {
      shortTerm: 0,
      longTerm: 0,
      source: "none",
      warning:
        "2024 Schedule D has a capital loss carryover, but 2024 Form 1040 line 15 was not extracted so the carryover worksheet could not be computed.",
    };
  }

  const computed = runWorksheetLines(
    taxableIncome,
    line21,
    scheduleD.line7 ?? 0,
    scheduleD.line15 ?? 0,
  );
  if (printed) return reconcileWithPrinted(computed, printed);
  return { ...computed, source: "computed" };
}
