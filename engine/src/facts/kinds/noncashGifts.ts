/*
 * Form 8283 answers: one fact per noncash gift to charity, or per group of
 * similar items given on one date to one donee (irs-8283-inst-2025::sec::line-1::b03:
 * "enter each contribution and its date on a separate row"). The taxpayer
 * states each value; a vehicle's gross proceeds come from Form 1098-C.
 *
 * Next to the single total `charitable.noncash` (the deductions conversation's
 * amount for Schedule A line 12): when at least one gift fact exists, the gift
 * facts are the whole list of the year's noncash gifts, and line 12 is their
 * total; the single total is not read. So a gift never counts twice
 * (federal/8283/lines.ts noncashGiftsTotal; schedule-a/resolveInfo.ts).
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The kind of property, as the instructions sort it for the choice of section
 * (irs-8283-inst-2025::sec::which-sections-to-complete::b04–b05) and for the
 * line 2 boxes. A publicly traded security is one listed on an exchange, traded
 * over the counter with published quotations, or a mutual fund share with daily
 * quotations (::b04, 2.a–2.c); any other security is "other_security".
 */
export type NoncashPropertyType =
  | "publicly_traded_security"
  | "other_security"
  | "vehicle"
  | "clothing_household"
  | "art"
  | "collectible"
  | "real_estate"
  | "equipment"
  | "intellectual_property"
  | "digital_asset"
  | "inventory"
  | "conservation"
  | "other";

export interface NoncashGiftDonee {
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}

/* A qualified vehicle: a car, boat or airplane (irs-8283-inst-2025::sec::qualified-vehicle-donations::b01). */
export interface NoncashGiftVehicle {
  /* Column (b): printed only when the Form 1098-C (or other acknowledgment) is not attached. */
  vin?: string;
  acknowledgmentAttached: boolean;
  /* Form 1098-C: the gross proceeds of the donee's sale; absent when an exception applies. */
  grossProceeds?: number;
  /* Form 1098-C: an exception lets the donor deduct the FMV (::qualified-vehicle-donations::b03). */
  fmvException: boolean;
}

/*
 * Section B Part IV: the qualified appraiser, as the appraisal and the signed
 * Part IV name them (irs-8283-inst-2025::sec::part-iv-declaration-of-appraiser::b03:
 * "Each appraiser's taxpayer identification number (SSN or EIN) must be entered").
 */
export interface NoncashGiftAppraiser {
  name: string;
  title: string;
  /* Business address: number, street and room or suite. */
  street: string;
  city: string;
  state: string;
  zip: string;
  /* The appraiser's SSN or EIN, as printed on the signed Part IV. */
  identifyingNumber: string;
}

/*
 * Section B Part V: what the donee wrote on its signed acknowledgment
 * (irs-8283-inst-2025::sec::part-v-donee-acknowledgment::b01). The donee's
 * name and address are the gift's `donee`.
 */
export interface NoncashGiftDoneeAcknowledgment {
  /* The donee's employer identification number. */
  ein: string;
  /* MM/DD/YYYY: the date the donee received the property. */
  dateReceived: string;
  /* The title of the official who signed. */
  signerTitle: string;
}

/*
 * Section B Part II lines 4b to 4e: a gift of less than the entire interest
 * in a property (irs-8283-inst-2025::sec::part-ii-partial-interests-and-restricted-use::b01).
 * For such a gift, columns (d) to (f) describe the entire property (::line-3::b02),
 * and `fairMarketValue` is the value of the interest given.
 */
export interface NoncashGiftPartialInterest {
  /* Line 4b(2): the deductions claimed in prior years for gifts of an interest in the same property; 0 when none. */
  priorYearsDeduction: number;
  /* Line 4c: a prior year's donee, only when it is not this gift's donee. */
  priorYearDonee?: NoncashGiftDonee;
  /* Line 4d: for tangible property, where it is located or kept. */
  propertyLocation?: string;
  /* Line 4e: a person other than the donee that has actual possession of the property; absent when none. */
  personInPossession?: string;
  /*
   * The basis of the interest given, for a reduction to basis (ordinary income
   * property, unrelated use): `costBasis` is the entire property's (line-3::b02).
   */
  contributedInterestBasis?: number;
  /*
   * A later gift of a fractional interest in tangible personal property
   * (`priorYearsDeduction` above 0): the interest given now, valued at the
   * entire property's FMV on the day of the first fractional gift (this
   * year's fraction × that FMV). The gift deducts the smaller of this and
   * `fairMarketValue` (irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b01).
   */
  valueAtInitialContribution?: number;
}

/* Section B Part II lines 5a to 5c: the conditions placed on the gift (part-ii-partial-interests-and-restricted-use::b01). */
export interface NoncashGiftRestrictions {
  /* Line 5a: a temporary or permanent restriction on the donee's right to use or dispose of the property. */
  restrictsUseOrDisposal: boolean;
  /* Line 5b: the right to the income, the possession or the purchase of the property given to someone else. */
  rightsGivenToOthers: boolean;
  /* Line 5c: the property is limited to a particular use. */
  restrictedToParticularUse: boolean;
}

/*
 * A noncash gift a partnership or S corporation made, of which the taxpayer
 * deducts a share (irs-8283-inst-2025::sec::business-entities::b02). The
 * gift's amounts are the taxpayer's share from the Schedule K-1; each entity's
 * gifts take their own Form 8283 (::business-entities::b03).
 */
export interface NoncashGiftPassThrough {
  /* The entity that originally reported the gift, and its EIN (::which-sections-to-complete::b02). */
  entityName: string;
  identifyingNumber: string;
  /* A family pass-through entity, for a qualified conservation contribution (::which-sections-to-complete::b03). */
  familyPassThroughEntity: boolean;
  /* The section the entity completed on its own Form 8283 (::which-sections-to-complete::b01). */
  entitySection: "A" | "B";
  /* Section B line 3 column (c): the total appraised FMV (::line-3::b02). */
  totalAppraisedValue?: number;
  /* Section B line 3 column (h): the taxpayer's relevant basis in a qualified conservation contribution (::line-3::b04). */
  relevantBasis?: number;
  /* The three-year holding period exception (::deduction-for-donation-of-inventory::b07). */
  threeYearHoldingPeriodException?: boolean;
}

export interface NoncashGiftFactValue {
  /* Column (a). */
  donee: NoncashGiftDonee;
  propertyType: NoncashPropertyType;
  /* Column (c), as the taxpayer describes it (with the condition; for a vehicle the year, make, model and mileage). */
  description: string;
  /* Column (d): MM/DD/YYYY. */
  contributionDate: string;
  /* Column (e): MM/DD/YYYY, or "Various" for a group of similar items all held at least 12 months. */
  dateAcquired?: string;
  /* Column (f): purchase, gift, inheritance or exchange. */
  howAcquired?: string;
  /* Column (g). */
  costBasis?: number;
  /* The FMV on the date of the gift; column (h) unless a reduction applies. */
  fairMarketValue: number;
  /* Column (i): "Appraisal", "Thrift shop value", "Catalog", "Comparable sales". */
  valuationMethod: string;
  vehicle?: NoncashGiftVehicle;
  /*
   * Gifts with the same group name are similar items (coins, paintings, books,
   * clothing; irs-8283-inst-2025::sec::similar-items-of-property::b01): their
   * deductions add up for the $500 and $5,000 tests. Absent, the gift stands alone.
   */
  similarItemsGroup?: string;
  /*
   * A partial interest or a condition on the donee's use (::which-sections-to-complete::b06).
   * `partialInterest` or `restrictions` says the same and gives Section B Part II;
   * with only this flag, a Section B gift waits for them.
   */
  partialInterestOrRestrictedUse?: boolean;
  /* Clothing or a household item: in good used condition or better (::which-sections-to-complete::b05). */
  goodUsedCondition?: boolean;
  /*
   * A state or local tax credit the donor receives or expects in return for
   * the gift (California's natural heritage preservation credit, FTB 3503).
   * Above 15% of the FMV it reduces the deduction (irs-pub-526-2025::sec::deductible-as::b04,
   * ::b05; federal/8283/lines.ts). Absent: no such credit.
   */
  stateTaxCredit?: number;
  /* Section B line 3 column (b): the physical condition of tangible personal or real property, from the appraisal. */
  physicalCondition?: string;
  /*
   * Section B line 3 column (g): what the donee paid in a bargain sale. The
   * contribution is the FMV less this amount (irs-pub-526-2025::sec::bargain-sales::b01).
   */
  bargainSaleAmountReceived?: number;
  /* Section B line 2b(1): the NPS project number of a certified historic structure ("00000" for a single listed building). */
  certifiedHistoricStructureNpsNumber?: string;
  partialInterest?: NoncashGiftPartialInterest;
  restrictions?: NoncashGiftRestrictions;
  /* Section B Part IV. */
  appraiser?: NoncashGiftAppraiser;
  /* Section B Part V. */
  doneeAcknowledgment?: NoncashGiftDoneeAcknowledgment;
  /*
   * The donee uses, or is expected to use, the property for a purpose
   * unrelated to its exempt function (the Part V question). Tangible personal
   * property put to an unrelated use deducts at most its basis
   * (irs-pub-526-2025::sec::capital-gain-property::b02, ::b04). Absent: no.
   */
  unrelatedUse?: boolean;
  /*
   * true when the donee is a 50% limit organization (Pub. 526's first
   * category: a church, a school, a hospital, a publicly supported charity, a
   * government unit, a private operating foundation, ...) and the gift is made
   * "to" it; false for any other qualified organization (a private
   * nonoperating foundation, a veterans' post, a fraternal society, a
   * cemetery) or a gift "for the use of" one, held in trust for it
   * (irs-pub-526-2025::sec::types-of-qualified-organizations-2::b01–b03).
   * Read for the limits by percentage of AGI only when the answer
   * `charitable.all_to_fifty_percent_organizations` is false.
   */
  fiftyPercentOrganization?: boolean;
  passThrough?: NoncashGiftPassThrough;
}

export interface NoncashGiftFact {
  giftSlug: string;
  gift: NoncashGiftFactValue;
  factKey: string;
}

const NONCASH_GIFT_CATEGORY = "charitable";
const NONCASH_GIFT_PREFIX = "charitable.noncash_gift.";

export function makeNoncashGiftFactKey(giftSlug: string): string {
  return `${NONCASH_GIFT_PREFIX}${giftSlug}`;
}

export function isNoncashGiftFactKey(key: string): boolean {
  return key.startsWith(NONCASH_GIFT_PREFIX) && key.length > NONCASH_GIFT_PREFIX.length;
}

/* Every noncash gift fact, in the order recorded: the order of the Form 8283 rows. */
export function getNoncashGiftFacts(facts: ReadonlyArray<FactRow>): NoncashGiftFact[] {
  return facts
    .filter((row) => row.category === NONCASH_GIFT_CATEGORY && isNoncashGiftFactKey(row.key))
    .map((row) => ({
      giftSlug: row.key.slice(NONCASH_GIFT_PREFIX.length),
      gift: row.value as NoncashGiftFactValue,
      factKey: row.key,
    }));
}
