export {
  computeCapitalLossCarryoverFrom2024,
  type CapitalLossCarryoverResult,
} from "./capitalLossCarryover.js";
export { amountInWords } from "./carriedAmounts.js";
export { computePriorYearFederalTax, type PriorYearFederalTaxResult } from "./form2210PriorTax.js";
export { computePriorYearCaTax, type PriorYearCaTaxResult } from "./ftb5805PriorTax.js";
export {
  resolvePriorYearFacts,
  type DerivedPriorYearFact,
  type ResolvedPriorYearFacts,
} from "./resolvePriorYearFacts.js";
export {
  priorYearWorkpaper,
  type CarryforwardCandidate,
  type CarryforwardStatus,
  type PriorYearActivitySignals,
  type PriorYearIncomeRow,
  type PriorYearWorkpaper,
} from "./workpaper.js";
