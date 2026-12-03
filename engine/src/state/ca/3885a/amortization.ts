/*
 * FTB 3885A Part IV, amortization (lines 9 to 12). Line 9 takes each cost whose
 * amortization begins in 2025, "Use the California basis and the California
 * recovery period" (ca-3885a-inst-2025::sec::line-9::b01); line 11 the
 * California amortization of costs that began before 2025. A cost listed with
 * the 2025 costs that began in another year goes on line 11 with its months in
 * 2025, as Form 4562 puts it on line 43 (federal/4562/amortization.ts).
 *
 * Research or experimental expenditures (a cost under section 174 or 174A):
 * California applies "Section 174 of the Internal Revenue Code as it read on
 * January 1, 2015" (ca-rtc-2025::sec::s17201.1::a), and the instructions list
 * "Federal modifications to amortization of research and experimental
 * expenditures (IRC Sections 174 and 174A)" as a difference
 * (ca-3885a-inst-2025::sec::b-federal-state-differences::b03). That section let
 * the taxpayer deduct them or amortize them over 60 months or more, so the
 * California period is asked of every such cost (californiaPeriodMonths); the
 * federal period never stands in.
 */

import type { ActivityDepreciation, AmortizedCost } from "../../../facts/index.js";
import {
  amortizationExact,
  amortizationIn2025,
  amortizationThisYear,
  beginsIn2025,
} from "../../../federal/4562/amortization.js";
import { roundDollars, sum } from "../../../money.js";

export interface CaliforniaAmortizationRow {
  cost: AmortizedCost;
  /* Column (c): the California amount, rounded. */
  basis: number;
  /* Column (e): the California period in months; undefined while it is asked. */
  periodMonths: number | undefined;
  /* Column (f); undefined while the period is asked. */
  amortization: number | undefined;
}

export interface CaliforniaAmortization {
  line9: CaliforniaAmortizationRow[];
  line10: number | undefined;
  line11: number | undefined;
  line12: number | undefined;
  /* A research cost has no California period yet: lines 10 and 12 wait. */
  waits: boolean;
  gap?: string;
}

export const CA_RESEARCH_DEDUCTED_GAP =
  "California deducts these research or experimental expenditures in 2025 (section 174(a) as it read on January 1, 2015, ca-rtc-2025::sec::s17201.1::a) while the federal return amortizes them; no FTB instruction says where that deduction goes, and the engine does not figure it.";

const RESEARCH_SECTIONS: ReadonlyArray<string> = ["174", "174A"];
const PREFIXES: ReadonlyArray<string> = ["IRC", "SECTION", "SEC"];

/* The Code section as letters and digits only, upper case, without "IRC" or "Sec.": "§ 174(a)" is "174A". */
function sectionOf(codeSection: string): string {
  const letters = [...codeSection.toUpperCase()]
    .filter((char) => (char >= "0" && char <= "9") || (char >= "A" && char <= "Z"))
    .join("");
  const prefix = PREFIXES.find((each) => letters.startsWith(each));
  return prefix ? letters.slice(prefix.length) : letters;
}

/* A cost of research or experimental expenditures (section 174 or 174A). */
export const isResearchCost = (cost: AmortizedCost) =>
  RESEARCH_SECTIONS.includes(sectionOf(cost.codeSection));

/* The California period in months; undefined while a research cost's is not stated. */
function californiaPeriod(cost: AmortizedCost): number | "deducted" | undefined {
  if (cost.californiaPeriodMonths !== undefined) return cost.californiaPeriodMonths;
  return isResearchCost(cost) ? undefined : cost.periodMonths;
}

/* The cost in California terms: its California amount over its California period. */
function californiaCost(cost: AmortizedCost, periodMonths: number): AmortizedCost {
  return { ...cost, amount: cost.californiaAmount ?? cost.amount, periodMonths };
}

/* Each cost with its California period, or undefined while it waits; a "deducted" cost is a gap. */
function californiaCosts(costs: AmortizedCost[]) {
  return costs.map((cost) => {
    const period = californiaPeriod(cost);
    return {
      cost,
      california: typeof period === "number" ? californiaCost(cost, period) : undefined,
      deducted: period === "deducted",
    };
  });
}

/* Lines 9 to 12 for one activity. Lines 10 and 12 add with cents and round once, as Form 4562 line 44 does. */
export function californiaAmortization(depreciation: ActivityDepreciation): CaliforniaAmortization {
  const costs = californiaCosts(depreciation.amortizedCosts ?? []);
  const gap = costs.some((each) => each.deducted) ? CA_RESEARCH_DEDUCTED_GAP : undefined;
  const waits = costs.some((each) => each.california === undefined && !each.deducted);
  const thisYear = costs.filter((each) => beginsIn2025(each.cost));
  const line9 = thisYear.map(({ cost, california }) => ({
    cost,
    basis: roundDollars(cost.californiaAmount ?? cost.amount),
    periodMonths: california?.periodMonths,
    amortization: california && amortizationThisYear(california),
  }));
  const exact = thisYear.map(({ california }) => california && amortizationExact(california));
  const earlier = costs
    .filter((each) => !beginsIn2025(each.cost))
    .map(({ california }) => california && amortizationIn2025(california));
  const prior = depreciation.californiaPriorYearAmortization ?? depreciation.priorYearAmortization;
  const line10 = line9.length === 0 || waits ? undefined : roundDollars(sum(...exact));
  const earlierWait = earlier.some((amount) => amount === undefined);
  const line11 =
    earlierWait || (earlier.length === 0 && prior === undefined)
      ? undefined
      : roundDollars(sum(...earlier, prior));
  const line12 =
    waits || (line9.length === 0 && line11 === undefined)
      ? undefined
      : roundDollars(sum(...exact, ...earlier, prior));
  return { line9, line10, line11, line12, waits, gap };
}
