/*
 * Form 2210 line 8 worksheet: computes 2024 tax for the 2025 underpayment
 * penalty safe harbor (irs-2210-inst-2025::sec::line-8::b01, ::line-19::b02).
 *
 * Add 2024 Form 1040 line 22 + listed 2024 Schedule 2 lines (4, 8, 9, 10, 11,
 * 12, 14, 15, 16, 17a, 17c–17j, 17l, 17z, 19), then subtract listed refundable
 * credits (1040 lines 27, 28, 29 and Schedule 3 lines 9, 12, 13d).
 */

import type {
  PriorYearForm1040FactValue,
  PriorYearSchedule2FactValue,
  PriorYearSchedule3FactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

export interface PriorYearFederalTaxResult {
  /** Computed 2024 tax for Form 2210 line 8 (before the 110% AGI multiplier). */
  tax: number | undefined;
  /** True when Schedule 2 had lines not extracted and line 24 was used as fallback. */
  approximate: boolean;
  warning?: string;
}

function schedule2Additions(schedule2: PriorYearSchedule2FactValue | undefined): number {
  if (!schedule2) return 0;
  return sum(
    schedule2.line4,
    schedule2.line8,
    schedule2.line9,
    schedule2.line10,
    schedule2.line11,
    schedule2.line12,
    schedule2.line14,
    schedule2.line15,
    schedule2.line16,
    schedule2.line17a,
    schedule2.line17c,
    schedule2.line17d,
    schedule2.line17e,
    schedule2.line17f,
    schedule2.line17g,
    schedule2.line17h,
    schedule2.line17i,
    schedule2.line17j,
    schedule2.line17l,
    schedule2.line17z,
    schedule2.line19,
  );
}

function refundableCreditSubtractions(
  form1040: PriorYearForm1040FactValue,
  schedule3: PriorYearSchedule3FactValue | undefined,
): number {
  return sum(
    form1040.lines.line27,
    form1040.lines.line28,
    form1040.lines.line29,
    schedule3?.line9,
    schedule3?.line12,
    schedule3?.line13d,
  );
}

export function computePriorYearFederalTax(
  form1040: PriorYearForm1040FactValue,
  schedule2?: PriorYearSchedule2FactValue,
  schedule3?: PriorYearSchedule3FactValue,
): PriorYearFederalTaxResult {
  const { line22, line23, line24 } = form1040.lines;
  const credits = refundableCreditSubtractions(form1040, schedule3);

  if (line22 === undefined) {
    if (line24 === undefined) return { tax: undefined, approximate: false };
    return {
      tax: atLeast(0, roundDollars(line24 - credits)),
      approximate: true,
      warning:
        "2024 Form 1040 line 22 was not extracted; Form 2210 prior-year tax fell back to line 24.",
    };
  }

  const hasOtherTaxes = (line23 ?? 0) > 0;
  if (hasOtherTaxes && !schedule2) {
    const fallbackBase = line24 ?? sum(line22, line23);
    return {
      tax: atLeast(0, roundDollars(fallbackBase - credits)),
      approximate: true,
      warning:
        "2024 Form 1040 line 23 has other taxes, but Schedule 2 was not extracted; verify Form 2210 line 8 if excluded Schedule 2 lines (5, 6, 13, 17b, 17k) apply.",
    };
  }

  const additions = schedule2Additions(schedule2);
  return {
    tax: atLeast(0, roundDollars(sum(line22, additions) - credits)),
    approximate: false,
  };
}
