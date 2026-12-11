/*
 * FTB 5805 line 5 / FTB 5805F line 9 worksheet: computes 2024 California tax
 * for the 2025 underpayment penalty safe harbor
 * (ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b01).
 *
 * 2024 Form 540 lines 48 + 61 + 62 + IRC Section 453A interest from line 63,
 * minus line 34 (tax on lump-sum and accumulation distributions).
 */

import type { PriorYearForm540FactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

export interface PriorYearCaTaxResult {
  tax: number | undefined;
  approximate: boolean;
  warning?: string;
}

export function computePriorYearCaTax(form540: PriorYearForm540FactValue): PriorYearCaTaxResult {
  const { line34, line48, line61, line62, line63Section453AInterest, line64 } = form540.lines;

  if (line48 === undefined) {
    if (line64 === undefined) return { tax: undefined, approximate: false };
    return {
      tax: atLeast(0, roundDollars(line64 - (line34 ?? 0))),
      approximate: true,
      warning:
        "2024 Form 540 line 48 was not extracted; FTB 5805 prior-year California tax fell back to line 64.",
    };
  }

  const total = sum(line48, line61, line62, line63Section453AInterest) - (line34 ?? 0);
  return {
    tax: atLeast(0, roundDollars(total)),
    approximate: false,
  };
}
