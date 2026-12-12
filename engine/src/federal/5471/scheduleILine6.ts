/*
 * Schedule I line 6: "If previously taxed E&P (PTEP) were distributed, enter
 * the amount of foreign currency gain or (loss) recognized on the
 * distribution, computed under section 986(c)", which a noncorporate
 * shareholder includes "as 'Other income' on Schedule 1 (Form 1040), line 8z"
 * (irs-5471-inst-2025::sec::line-6::b01).
 *
 * Separate Schedule P computes that gain from the filer's own distributions
 * of PTEP, each at the spot rate of its day less its dollar basis
 * (federal/5471-schedule-p/copies.ts, exchangeGainOf). Every category of filer
 * that completes Schedule I (4, 5a, 5b) also completes Schedule P ("A separate
 * Schedule P must be completed by each Category 1a, 1b, 4, 5a, or 5b filer",
 * ::schedule-p::b01), so line 6 reads Schedule P. The stated
 * ptepExchangeGainOrLoss is the source only when Schedule P does not file for
 * the corporation: its explicit decision says no.
 */

import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { Unsupported } from "../../types.js";
import { schedulePTotals } from "../5471-schedule-p/copies.js";
import type { Form5471Totals } from "./corporations.js";
import { itemHSpouses, spousesOfInputs } from "./itemHSpouse.js";

const SCHEDULE_P_DECISION = "decisions.scope.must_file_5471_schedule_p";

export interface ScheduleILine6 {
  /* Whole dollars, a gap, or undefined: no distribution of PTEP, or while Schedule P waits. */
  amount: number | Unsupported | undefined;
  /* Schedule P files for the corporation and still waits for an answer: line 6 waits with it. */
  waits: boolean;
}

/* Line 6 of each Form 5471 copy, and of each item H spouse's interest (itemHSpouse.ts), by the fact's slug. */
export function scheduleILine6ByCorporation(
  inputs: ResolverInputs,
  totals: Form5471Totals | undefined,
): Record<string, ScheduleILine6> {
  const spouses = itemHSpouses(totals, spousesOfInputs(inputs));
  const copies = [...(totals?.copies ?? []), ...spouses.covered.map((each) => each.interest)];
  const declined = inputs.decisionByKey.get(SCHEDULE_P_DECISION) === false;
  const accounts =
    declined || copies.length === 0 ? [] : (schedulePTotals(inputs)?.corporations ?? []);
  const line6Of = (copy: (typeof copies)[number]): ScheduleILine6 => {
    const account = accounts.find((each) => each.slug === copy.slug);
    if (account === undefined) {
      return {
        amount: roundDollars(copy.fact.shareholderIncome?.ptepExchangeGainOrLoss),
        waits: false,
      };
    }
    return account.waits
      ? { amount: undefined, waits: true }
      : { amount: account.exchangeGain, waits: false };
  };
  return Object.fromEntries(copies.map((copy) => [copy.slug, line6Of(copy)]));
}
