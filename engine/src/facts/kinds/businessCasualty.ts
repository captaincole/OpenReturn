/*
 * Form 4684 Section B answers: one fact per casualty or theft of property used
 * in a trade or business or for income-producing purposes. "Use a separate Form
 * 4684, Section B, Part I, for each casualty or theft" and a separate column of
 * lines 20 through 27 for each item
 * (irs-4684-inst-2025::sec::section-b-business-and-income-producing::b01). The
 * taxpayer states each amount. Property used as an employee is not recorded: its
 * loss "cannot be deducted or applied in the netting process" (the same block).
 */

import type { FraudulentArrangement, PrecedingYearElection } from "./casualty.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Part II column (b)(i): trade, business, rental or royalty property; column
 * (b)(ii): income-producing property, "property held for investment, such as
 * stocks, notes, bonds, gold, silver, vacant lots, and works of art"
 * (irs-4684-inst-2025::sec::part-ii-column-a::b01).
 */
export type BusinessCasualtyUse = "trade_or_business" | "income_producing";

export interface BusinessCasualtyPropertyValue {
  /* Line 19: the type, location and date acquired, as one line: "Delivery van, Tulsa OK, acquired 03/02/2021". */
  description: string;
  use: BusinessCasualtyUse;
  /* Part II: line 29 for property held 1 year or less, line 34 for more (line-28::b01). */
  heldMoreThanOneYear: boolean;
  /* Line 20: cost or adjusted basis (line-20::b01). */
  costBasis: number;
  /* Line 21: received or expected, whether or not a claim was filed; 0 when none (line-3::b01). */
  reimbursement: number;
  /* The part of line 21 received in 2025: line 22's gain when line 21 is more than line 20 (line-4::b01). Asked only then. */
  reimbursementReceived?: number;
  /* Lines 23 and 24. */
  fairMarketValueBefore: number;
  fairMarketValueAfter: number;
  /* Line 26 note: "If the property was totally destroyed by casualty or lost from theft, enter on line 26 the amount from line 20." Absent: no. */
  totallyDestroyed?: boolean;
  /*
   * A gain on property held more than 1 year that Form 4797 Part III recaptures
   * as ordinary income (section 1245, 1250, 1252, 1254 or 1255 property): "complete
   * Form 4797, Part III, and this line, instead of Form 4684, line 34"
   * (line-33::b01). Asked only for such a gain.
   */
  subjectToRecapture?: boolean;
  /*
   * A home used for business or rented out: line 27 is the deductible loss from
   * Form 8829 line 35, or from a section 280A(c)(5) statement
   * (home-used-for-business-or-rented-out::b01). Absent: no.
   */
  homeUsedForBusinessOrRented?: boolean;
}

export interface BusinessCasualtyEventFactValue {
  /* Part II column (a): "Fire", "Hurricane" (part-ii-column-a::b01). */
  description: string;
  date?: string; // MM/DD/YYYY
  /* Section D needs a federally declared disaster with its FEMA number. Absent: no. */
  federallyDeclaredDisaster?: boolean;
  femaDeclarationNumber?: string;
  /* Section D, Part I; absent: no election. */
  precedingYearElection?: PrecedingYearElection;
  /* A loss from a fraudulent investment arrangement claimed without Section C (line-19::b01). */
  fraudulentArrangement?: FraudulentArrangement;
  /* Properties A through D, in order. */
  properties: BusinessCasualtyPropertyValue[];
}

export interface BusinessCasualtyEventFact {
  eventSlug: string;
  event: BusinessCasualtyEventFactValue;
  factKey: string;
}

const BUSINESS_CASUALTY_CATEGORY = "other";
const BUSINESS_CASUALTY_PREFIX = "business_casualty.";

export function makeBusinessCasualtyEventFactKey(eventSlug: string): string {
  return `${BUSINESS_CASUALTY_PREFIX}${eventSlug}`;
}

export function isBusinessCasualtyEventFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === BUSINESS_CASUALTY_PREFIX && parts[1] !== "";
}

/* Every business casualty fact, in the order recorded: the order of the Section B Parts I. */
export function getBusinessCasualtyEventFacts(
  facts: ReadonlyArray<FactRow>,
): BusinessCasualtyEventFact[] {
  return facts
    .filter(
      (row) =>
        row.category === BUSINESS_CASUALTY_CATEGORY && isBusinessCasualtyEventFactKey(row.key),
    )
    .map((row) => ({
      eventSlug: row.key.slice(BUSINESS_CASUALTY_PREFIX.length),
      event: row.value as BusinessCasualtyEventFactValue,
      factKey: row.key,
    }));
}
