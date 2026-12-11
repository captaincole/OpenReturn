/*
 * A Schedule C business with box 32b checked: "Some investment is not at risk
 * ... complete Form 6198 to figure the loss to enter on line 31"
 * (irs-1040sc-inst-2025::sec::line-32::b03). Form 6198 line 1 is the business's
 * loss before the at-risk rules, line 29 less line 30: "your ordinary income or
 * loss from the at-risk activity without regard to the at-risk limitations"
 * (irs-6198-inst-2025::sec::line-1::b01; the Schedule C loss of the
 * ::line-5::b02 example). A loss carried from an earlier year is already in Part V
 * as a prior year loss (::part-i::b01), so line 1 includes it. Takes the line as
 * an argument, so schedule-c/lines.ts can read it with no circle of imports.
 */

import type { BusinessFactValue } from "../../facts/index.js";
import {
  dispositionEntries,
  figureForm6198,
  hasDispositionLoss,
  type AtRiskActivity,
  type Form6198Outcome,
} from "../6198/figure.js";
import type { PartIEntry } from "../6198/lines.js";

/* The one Part I item of a business: its loss on line 1, which line 31 takes the allowed part of. */
export const SCHEDULE_C_LOSS = "schedule_c_line_31";
/* Line 2b from the business's Form 4797 sales, which Form 4797 takes the allowed part of (4797/atRiskLimit.ts). */
export const FORM_4797_SALES = "form_4797_sales";
type Source = typeof SCHEDULE_C_LOSS | typeof FORM_4797_SALES;

/*
 * Line 2b from the sale facts that name the business: their gains and losses
 * combined, "without regard to the at-risk limitations"
 * (irs-6198-inst-2025::sec::lines-2a-2b-and-2c::b01). A reason when a sale
 * cannot be figured, or when the business also states a line 2b, which could
 * hold the same sales twice.
 */
function salesEntry(business: BusinessFactValue): PartIEntry<Source> | string | undefined {
  const sales = business.form4797Sales;
  if (sales === undefined) return undefined;
  if (sales.net === undefined) {
    return "a Form 4797 sale of the business cannot be figured, and Form 6198 line 2b takes its gain or loss";
  }
  if (sales.net === 0) return undefined;
  if (business.atRisk?.dispositions?.form4797 !== undefined) {
    return "the business states a Form 6198 line 2b amount and has Form 4797 sales, which line 2b takes; the engine does not know whether the stated amount holds the same sales";
  }
  return { line: "2b", amount: sales.net, source: FORM_4797_SALES };
}

/* The line 2b loss of the business's Form 4797 sales, a negative amount; 0 with none. */
const salesLoss = (business: BusinessFactValue): number =>
  Math.min(0, business.form4797Sales?.net ?? 0);

/*
 * Form 6198 files for the business: box 32b with a loss on line 29 less line
 * 30 (irs-1040sc-inst-2025::sec::line-32::b01), or with a loss on lines 2a to
 * 2c from selling the business's assets: the activity "incurred a loss"
 * (irs-6198-inst-2025::sec::who-must-file::b01).
 */
export function businessNeedsForm6198(
  business: BusinessFactValue,
  beforeAtRisk: number | undefined,
): boolean {
  if (business.allInvestmentAtRisk !== false || beforeAtRisk === undefined) return false;
  return beforeAtRisk < 0 || hasDispositionLoss(business.atRisk) || salesLoss(business) < 0;
}

/* The business's activity for Form 6198; factKey is the business fact, which holds atRisk. */
export function businessAtRiskActivity(
  business: BusinessFactValue,
  beforeAtRisk: number,
  factKey = "business",
): AtRiskActivity<Source> {
  const amounts = business.atRisk;
  const sales = salesEntry(business);
  return {
    factKey,
    title: `${business.name ?? business.activity} (Schedule C)`,
    description: amounts?.description ?? business.activity,
    entries: [
      { line: "1", amount: beforeAtRisk, source: SCHEDULE_C_LOSS },
      ...dispositionEntries<Source>(amounts),
      ...(typeof sales === "object" ? [sales] : []),
    ],
    amounts,
    owner: business.owner ?? "taxpayer",
  };
}

export function figureBusinessForm6198(
  business: BusinessFactValue,
  beforeAtRisk: number,
  factKey?: string,
): Form6198Outcome<Source> {
  const activity = businessAtRiskActivity(business, beforeAtRisk, factKey);
  const sales = salesEntry(business);
  if (typeof sales === "string")
    return { kind: "unsupported", reason: `${activity.title}: ${sales}.` };
  return figureForm6198(activity);
}

/*
 * Line 31 for a business on Form 6198: the allowed part of the line 1 loss
 * (the ::line-5::b02 example: a $4,600 loss, a $3,100 gain and $600 allowed
 * over it give $3,700). With a profit, the profit, unless the amounts at risk
 * end below zero (recapture, figure.ts profitYearRecapture). Undefined while
 * the form waits or cannot be figured.
 */
export function allowedBusinessLoss(
  business: BusinessFactValue,
  beforeAtRisk: number,
): number | undefined {
  const outcome = figureBusinessForm6198(business, beforeAtRisk);
  if (outcome.kind !== "figured") return undefined;
  return outcome.figures.entries.find((entry) => entry.source === SCHEDULE_C_LOSS)?.allowed;
}
