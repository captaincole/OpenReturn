/*
 * Schedule R (California): one trade or business that an individual conducts
 * inside and outside California and apportions by formula. "Nonresidents and
 * resident individuals eligible for the other state tax credit who have income
 * or loss from a trade or business activity conducted within and outside
 * California generally must apportion their income"; "Individuals complete
 * only Schedules R-1, R-2, and lines 17, 18a, and 18b on Schedule R"
 * (ca-100-sched-r-inst-2025::sec::b-individuals::b01).
 *
 * One fact per business: each separate trade or business apportions on its own
 * Schedule R (::k-income-loss-from-a-separate-trade-or-business::b01). The
 * taxpayer states every amount: no official document carries them. The
 * engine never sorts a sale into California itself (market assignment, the
 * destination rule): the taxpayer states the California part of each kind.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Schedule R-1 Part A line 1 and Part B line 3: sales, "gross receipts, less
 * returns, and allowances" (::g-sales-factor::b05). Each amount is optional:
 * absent means none.
 */
export interface CaApportionmentSales {
  /* Line 1 column (a): sales of tangible personal property everywhere. */
  tangibleEverywhere?: number;
  /* Line 1a(i): tangible sales delivered to California purchasers, shipped from outside California (::line-1a::b01). */
  shippedFromOutsideToCalifornia?: number;
  /* Line 1a(ii): the same, shipped from within California. */
  shippedFromWithinToCalifornia?: number;
  /* Line 1b(i): shipped from California to the U.S. Government (::line-1b::b01). */
  shippedFromCaliforniaToUsGovernment?: number;
  /* Line 1b(ii): shipped from California to a purchaser in a state where the business is not taxable. */
  shippedFromCaliforniaToUntaxedState?: number;
  /* Line 1c column (a): other gross receipts everywhere (services, intangibles, rents, other). */
  otherReceiptsEverywhere?: number;
  /* Line 1c(i) to (iv) column (b): the California part of each kind, by market assignment (::line-1c::b01). */
  servicesCalifornia?: number;
  intangiblesCalifornia?: number;
  rentalLeasingCalifornia?: number;
  otherReceiptsCalifornia?: number;
  /*
   * Line 1d: a partner's share of a unitary partnership's or LLC's sales
   * (::line-1d::b01), everywhere and in California. Part A only: Part B has
   * no line for it, so a three-factor business states its share in the kinds
   * above (::c-partnerships-and-limited-liability-companies::b02).
   */
  partnershipEverywhere?: number;
  partnershipCalifornia?: number;
}

/* An owned property's original cost at the beginning and the end of the year (::e-property-factor::b02). */
export interface CaPropertyYearValues {
  beginning: number;
  end: number;
}

/* One row of Part B line 1: everywhere and in California. */
export interface CaOwnedPropertyRow {
  everywhere: CaPropertyYearValues;
  california: CaPropertyYearValues;
}

/*
 * Schedule R-1 Part B line 1: property used in the business, at original
 * cost. A row that is absent holds none.
 */
export interface CaApportionmentProperty {
  inventory?: CaOwnedPropertyRow;
  buildings?: CaOwnedPropertyRow;
  machineryAndEquipment?: CaOwnedPropertyRow;
  furnitureAndFixtures?: CaOwnedPropertyRow;
  land?: CaOwnedPropertyRow;
  otherTangible?: CaOwnedPropertyRow;
  /*
   * The net annual rent paid for rented property used in the business:
   * "Rented property is valued at eight times the net annual rental rate"
   * (::e-property-factor::b02). The engine multiplies.
   */
  rentedNetAnnualRent?: { everywhere: number; california: number };
}

/* Schedule R-2, Sales and General Questionnaire. An explanation is asked only where the form asks for one. */
export interface CaApportionmentQuestionnaire {
  /* Line 1: the nature and locations of the California business activities. */
  californiaActivities: string;
  /* Line 2: the title and principal activity of each joint venture, partnership or LLC. Absent: none. */
  jointVentures?: string;
  /* Line 3, and the explanation when "No". */
  usGovernmentSalesIncluded: boolean;
  usGovernmentExplanation?: string;
  /* Line 4, and the explanation when "No". */
  untaxedStateSalesIncluded: boolean;
  untaxedStatesExplanation?: string;
  /* Line 5a, and the description when "Yes". */
  reasonableApproximationUsed: boolean;
  approximationDescription?: string;
  /* Line 5b, asked when line 5a is "Yes" (::line-5b::b01), and the new method when "Yes". */
  approximationMethodChanged?: boolean;
  newMethodDescription?: string;
  /* Line 6, and the explanation when "No". */
  itemsTreatedConsistently: boolean;
  consistencyExplanation?: string;
  /* Line 7, and the explanation when "Yes". */
  apportionmentMethodChanged: boolean;
  methodChangeExplanation?: string;
  /* Line 8, and the selling member and the immune activity when "No". */
  californiaDestinationSalesIncluded: boolean;
  immuneSalesExplanation?: string;
  /* Line 9, and the explanation when "No". */
  ultimateDestinationSalesIncluded: boolean;
  ultimateDestinationExplanation?: string;
}

export interface CaApportioningBusinessFactValue {
  /*
   * The Schedule C business (the id of its business.<id> fact) whose income
   * this Schedule R apportions: Schedule CA (540NR) Section B line 3. Absent:
   * an activity on Schedule E, line 5 ("enter the amount from line 18b on
   * Schedule CA (540NR), Part II, Section B, line 3 or line 5, column E",
   * ::b-individuals::b01).
   */
  businessId?: string;
  /*
   * Line 17: "the total income from the trade or business after any
   * adjustment for federal and state differences" (::b-individuals::b01). A
   * loss is negative.
   */
  businessIncome: number;
  /*
   * More than 50 percent of the business's gross business receipts come from
   * agricultural or extractive activities: the three-factor formula of Part B
   * (::g-sales-factor::b02, ::b03). Otherwise the single-sales factor of Part A.
   */
  qualifiedBusinessActivity: boolean;
  sales: CaApportionmentSales;
  /* Part B only: property and payroll (::e-property-factor::b01, ::f-payroll-factor::b01). */
  property?: CaApportionmentProperty;
  payroll?: { everywhere: number; california: number };
  questionnaire?: CaApportionmentQuestionnaire;
}

export interface CaApportioningBusinessFact {
  key: string;
  value: CaApportioningBusinessFactValue;
}

const APPORTIONING_CATEGORY = "state_local_tax";
const APPORTIONING_PREFIX = "ca_schedule_r.business.";

export function makeCaApportioningBusinessKey(slug: string): string {
  return `${APPORTIONING_PREFIX}${slug}`;
}

export function isCaApportioningBusinessKey(key: string): boolean {
  return key.startsWith(APPORTIONING_PREFIX) && key.length > APPORTIONING_PREFIX.length;
}

/* Every apportioning business, in the order recorded: the order of the Schedules R. */
export function getCaApportioningBusinessFacts(
  facts: ReadonlyArray<FactRow>,
): CaApportioningBusinessFact[] {
  return facts
    .filter((row) => row.category === APPORTIONING_CATEGORY && isCaApportioningBusinessKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CaApportioningBusinessFactValue }));
}
