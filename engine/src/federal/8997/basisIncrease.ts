/*
 * The 5-year and 7-year basis increases the taxpayer states on a Part III event
 * (irs-8997-form-2025::sec::part-iii::b02), checked against the law:
 *
 * - The holding period: "In the case of any investment held for at least 5
 *   years ... 10 percent of the amount of gain deferred"; "held by the taxpayer
 *   for at least 7 years, in addition to any adjustment made under clause
 *   (iii) ... 5 percent" (usc-26-2025::sec::s1400z-2::b-2-B).
 * - The limit: "limited to 10 percent and 5 percent, respectively, of the
 *   remaining deferred gain" (cfr-26-2025::sec::s1.1400z2(b)-1::g-2). A 7-year
 *   row can hold both increases (part-iii::b02, "Adjustment to basis 5-year,"
 *   or ... "7-year"), so all the increases reach at most 15%.
 * - The gain included "is limited to the amount deferred ... reduced by any
 *   increase in the basis" (s1.1400z2(b)-1::e-5).
 *
 * The base is the deferred gain the fact states: the gain that remained at the
 * start of the year, or the gain deferred this year. Each event's increase and
 * inclusion are for the portion it disposed of, so their sums over the year
 * stay within it. A fact that breaks one of these cannot fill its rows.
 */

import type { QofEventValue, QofHoldingPeriod, QofInvestmentFactValue } from "../../facts/index.js";
import { sum } from "../../money.js";

const LIMITS: Record<QofHoldingPeriod, { years: number }> = {
  "5_year": { years: 5 },
  "7_year": { years: 7 },
};

/* The share of the deferred gain the 5-year increases, and all the increases, may reach. */
const FIVE_YEAR_PERCENT = 10;
const ALL_INCREASES_PERCENT = 15;

const TERMS = { shortTerm: "short-term", longTerm: "long-term" } as const;

/* The anniversary of the date acquired, YYYY-MM-DD: "at least" the years have passed on it. */
function anniversary(dateAcquired: string, years: number): string {
  return `${Number(dateAcquired.slice(0, 4)) + years}${dateAcquired.slice(4)}`;
}

/*
 * The holding period of an investment received from another taxpayer (code F)
 * can include the transferor's ("Tacking with deceased owner or deemed owner of
 * a grantor trust", s1.1400Z2(b)-1::d-1-iii; a contribution to a partnership,
 * d-1-ii), and so can the continuation of another fund's investment (a
 * reorganization, d-1-ii). Its date acquired does not date the period, so
 * the check is left out for both.
 */
function holdingPeriodGap(value: QofInvestmentFactValue): string | undefined {
  if (value.specialGainCode === "F" || value.formerQofEin !== undefined) return undefined;
  const early = (value.events ?? []).find(
    ({ date, basisAdjustment }) =>
      basisAdjustment !== undefined &&
      date < anniversary(value.dateAcquired, LIMITS[basisAdjustment.holdingPeriod].years),
  );
  if (early?.basisAdjustment === undefined) return undefined;
  const { years } = LIMITS[early.basisAdjustment.holdingPeriod];
  return `a ${years}-year basis increase on an event of ${early.date}, before the investment was held ${years} years`;
}

function increases(
  events: readonly QofEventValue[],
  term: keyof typeof TERMS,
  only?: QofHoldingPeriod,
) {
  return sum(
    ...events
      .filter(
        ({ basisAdjustment }) => only === undefined || basisAdjustment?.holdingPeriod === only,
      )
      .map(({ basisAdjustment }) => basisAdjustment?.amount[term]),
  );
}

function columnGap(value: QofInvestmentFactValue, term: keyof typeof TERMS): string | undefined {
  const events = value.events ?? [];
  const deferred = value.deferredGain[term] ?? 0;
  const fiveYear = increases(events, term, "5_year");
  const all = increases(events, term);
  const included = sum(...events.map(({ includedGain }) => includedGain?.[term]));
  const words = TERMS[term];
  if (fiveYear * 100 > deferred * FIVE_YEAR_PERCENT) {
    return `5-year basis increases above ${FIVE_YEAR_PERCENT}% of its ${words} deferred gain`;
  }
  if (all * 100 > deferred * ALL_INCREASES_PERCENT) {
    return `basis increases above ${ALL_INCREASES_PERCENT}% of its ${words} deferred gain`;
  }
  if (sum(included, all) > deferred) {
    return `${words} included gain and basis increases that add to more than its deferred gain`;
  }
  return undefined;
}

/* Why the stated increases break the law, or undefined. Run after each event is well formed. */
export function basisIncreaseGap(value: QofInvestmentFactValue): string | undefined {
  return holdingPeriodGap(value) ?? columnGap(value, "shortTerm") ?? columnGap(value, "longTerm");
}
