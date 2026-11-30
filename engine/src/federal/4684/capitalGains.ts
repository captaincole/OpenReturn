/*
 * Form 4684 line 15, a net gain: Schedule D takes it in two parts. "Combine
 * your short-term gains with your short-term losses and include the net
 * short-term gain or (loss) on Schedule D (Form 1040), line 4", and the
 * long-term ones on line 11 (irs-4684-inst-2025::sec::line-15::b01).
 */

import type { CasualtyEventFactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import { hasGain, line12, propertyLines, sectionATotals } from "./lines.js";

export const MIXED_PERIOD_GAP =
  "A casualty whose loss properties were held for different periods splits its $100 reduction between short-term and long-term losses, and the instructions do not say how.";

/* What Schedule D lines 4 and 11 take from Form 4684; each part is undefined when no item has that period. */
export interface CasualtyCapitalGains {
  shortTerm: number | undefined;
  longTerm: number | undefined;
  gap: string | undefined;
  /* A holding period is not answered, or the totals wait. */
  waits: boolean;
}

type Item = { period: boolean | undefined; amount: number };

const NONE: CasualtyCapitalGains = {
  shortTerm: undefined,
  longTerm: undefined,
  gap: undefined,
  waits: false,
};

/* Each gain (line 4) is its own item; each event's loss (line 12) takes its loss properties' period. */
function itemsOf(events: readonly CasualtyEventFactValue[]): Item[] | string {
  const items: Item[] = [];
  for (const [index, event] of events.entries()) {
    for (const property of event.properties.filter(hasGain)) {
      items.push({
        period: property.heldMoreThanOneYear,
        amount: propertyLines(property).line4 ?? 0,
      });
    }
    const loss = line12(events, index) ?? 0;
    if (loss === 0) continue;
    const periods = new Set(
      event.properties
        .filter((each) => (propertyLines(each).line9 ?? 0) > 0)
        .map((each) => each.heldMoreThanOneYear),
    );
    if (periods.size > 1 && !periods.has(undefined)) return MIXED_PERIOD_GAP;
    items.push({ period: [...periods][0], amount: -loss });
  }
  return items;
}

const partOf = (items: readonly Item[], long: boolean): number | undefined => {
  const mine = items.filter((item) => item.period === long);
  return mine.length === 0 ? undefined : sum(...mine.map((item) => item.amount));
};

/*
 * The two parts, only when line 13 is more than line 14; with a net gain every
 * loss is in line 14 in full (Worksheet 1-1 caps only the losses above the gains).
 */
export function casualtyCapitalGains(
  events: readonly CasualtyEventFactValue[],
): CasualtyCapitalGains {
  if (events.length === 0) return NONE;
  const totals = sectionATotals(events);
  if (totals === undefined) return { ...NONE, waits: true };
  if ((totals.line13 ?? 0) <= (totals.line14 ?? 0)) return NONE;
  const items = itemsOf(events);
  if (typeof items === "string") return { ...NONE, gap: items };
  if (items.some((item) => item.period === undefined)) return { ...NONE, waits: true };
  return {
    shortTerm: partOf(items, false),
    longTerm: partOf(items, true),
    gap: undefined,
    waits: false,
  };
}

/* The facts whose holding period a net gain needs: every property with a gain or a loss in a net-gain year. */
export function needsHoldingPeriod(events: readonly CasualtyEventFactValue[]): boolean[] {
  const totals = events.length > 0 ? sectionATotals(events) : undefined;
  const netGain = totals !== undefined && (totals.line13 ?? 0) > (totals.line14 ?? 0);
  return events.map(
    (event) => netGain && event.properties.some((each) => each.heldMoreThanOneYear === undefined),
  );
}
