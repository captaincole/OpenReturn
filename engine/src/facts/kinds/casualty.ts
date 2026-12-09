/*
 * Form 4684 Section A answers: one fact per casualty or theft event of
 * personal-use property. The form files once per event through line 12
 * (irs-4684-inst-2025::sec::section-a-personal-use-property::b01), with one
 * column per property lost or damaged in it. The taxpayer states each amount;
 * the FEMA declaration number is public (FEMA.gov/Disaster). Business and
 * income-producing property (Section B) is not modeled.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface CasualtyPropertyValue {
  /* Line 1 "Type of Property": "House", "Car". */
  type: string;
  city?: string;
  state?: string;
  zip?: string;
  dateAcquired?: string; // MM/DD/YYYY
  /* Line 2. */
  costBasis: number;
  /* Line 3: received or expected, whether or not a claim was filed; 0 when none. */
  reimbursement: number;
  /*
   * The part of line 3 received in 2025: line 4's gain when line 3 is more than
   * line 2 (irs-4684-inst-2025::sec::line-4::b01). Asked only then.
   */
  reimbursementReceived?: number;
  /*
   * The part of the gain (line 3 more than line 2) that is not taxed this year,
   * 0 for none: a main-home gain excluded under section 121
   * (irs-4684-inst-2025::sec::line-3::b03, Pub. 523); insurance for unscheduled
   * contents of a main home in a federally declared disaster, on which "No
   * gain is recognized" (::gains-realized-on-homes-in-disaster::b01); or gain
   * postponed by buying replacement property (::gain-on-reimbursement::b01,
   * Pub. 547). Line 4 takes it off. Asked only for a gain.
   */
  gainNotRecognized?: number;
  /* Lines 5 and 6. */
  fairMarketValueBefore: number;
  fairMarketValueAfter: number;
  /*
   * Held more than 1 year, counted from the day after it was received to the
   * day of the casualty; inherited property counts as held more than 1 year
   * (irs-4684-inst-2025::sec::line-15::b01). Asked only when line 15 is a net
   * gain, which Schedule D takes as short-term and long-term parts.
   */
  heldMoreThanOneYear?: boolean;
  /*
   * A collectible: "Collectibles include works of art, rugs, antiques, metals
   * (such as gold, silver, and platinum bullion), gems, stamps, coins,
   * alcoholic beverages, and certain other tangible property"
   * (irs-1040sd-inst-2025::sec::line-18::b01). Its
   * long-term gain on line 4 goes on line 3 of the 28% Rate Gain Worksheet when
   * line 15 is more than zero (line-18::b02). Asked only for such a gain.
   */
  collectible?: boolean;
}

/*
 * Section D, Part I: the taxpayer elects under section 165(i) to deduct a loss
 * of a federally declared disaster on the return of the year before the loss
 * (irs-4684-inst-2025::sec::part-i-election-statement::b01). On this 2025 return
 * that is a loss sustained in 2026. Present means the election is made; the
 * event's own date is line 53.
 */
export interface PrecedingYearElection {
  /* Line 54: the street address, city or town, county or parish, state and ZIP code of the property. */
  damagedPropertyAddress: string;
}

/*
 * The individual or entity that conducted a fraudulent arrangement: Section C,
 * Part II, or line 19 of a fraud loss claimed without Section C
 * (irs-4684-inst-2025::sec::line-19::b01).
 */
export interface FraudulentArrangement {
  name: string;
  /* "If known". */
  tin?: string;
  /* "If known". */
  address?: string;
}

export interface CasualtyEventFactValue {
  /* The taxpayer's name for the event: "Fire", "Hurricane". */
  description: string;
  date?: string; // MM/DD/YYYY
  /* Section D, Part I; absent: no election. */
  precedingYearElection?: PrecedingYearElection;
  /*
   * The loss is attributable to a federally declared disaster: the box above
   * line 1, with the FEMA DR- or EM- number. A personal casualty loss that is
   * not is deductible only up to personal casualty gains (line 14 instructions).
   */
  federallyDeclaredDisaster: boolean;
  femaDeclarationNumber?: string;
  /*
   * A qualified disaster loss (Disaster Losses, "Qualified disaster losses"):
   * the $500 floor on line 11, no 10% of AGI floor, and an increased standard
   * deduction for a filer who does not itemize.
   */
  qualifiedDisasterLoss: boolean;
  /* Properties A through D, in order. */
  properties: CasualtyPropertyValue[];
}

export interface CasualtyEventFact {
  eventSlug: string;
  event: CasualtyEventFactValue;
  factKey: string;
}

const CASUALTY_CATEGORY = "other";
const CASUALTY_PREFIX = "casualty.";

export function makeCasualtyEventFactKey(eventSlug: string): string {
  return `${CASUALTY_PREFIX}${eventSlug}`;
}

export function isCasualtyEventFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === "casualty" && parts[1] !== "";
}

/* Every casualty event fact, in the order recorded: the order of the Forms 4684. */
export function getCasualtyEventFacts(facts: ReadonlyArray<FactRow>): CasualtyEventFact[] {
  return facts
    .filter((row) => row.category === CASUALTY_CATEGORY && isCasualtyEventFactKey(row.key))
    .map((row) => ({
      eventSlug: row.key.slice(CASUALTY_PREFIX.length),
      event: row.value as CasualtyEventFactValue,
      factKey: row.key,
    }));
}
