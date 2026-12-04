/*
 * Form 8825: the rental real estate of a partnership or an S corporation, as
 * the entity's own answers. "Partnerships and S corporations use Form 8825 to
 * report income and deductible expenses from rental real estate activities"
 * (irs-8825-inst-2025::sec::general-instructions::b01). The form belongs to the
 * entity's Form 1065 or Form 1120-S, which the engine does not prepare.
 *
 * These facts are the entity's, never the owner's: the owner's own rental
 * properties are rental.property.* facts (Schedule E), and the owner's share of
 * the entity's result arrives on a Schedule K-1 (scheduleK1.ts). No reader of
 * Schedule E or Form 1040 reads these facts.
 *
 * One entity fact (the name, the EIN, lines 21 and 22) and one fact per
 * property (line 1 and the property's column of lines 2 to 17). The order the
 * property facts were recorded is the order of the columns: A, B, C, ...
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 1 column (c) codes (irs-8825-inst-2025::sec::allowable-codes-for-other-information::b01). E is "Reserved for future use". */
export type EntityRentalOtherInfoCode = "A" | "B" | "C" | "D" | "F" | "G" | "H" | "I";

export interface EntityRentalOtherInfo {
  code: EntityRentalOtherInfoCode;
  /*
   * The face asks to "specify" codes A, B and F and to give "a brief
   * description" for code I; "For codes A–I, include relevant supplementary
   * description on Form 8825 or on a separate statement"
   * (irs-8825-face-2025::sec::face-page-2::b02). The engine prints it in
   * column (c) (federal/8825/DECISIONS.md, 8825-1).
   */
  description?: string;
}

/*
 * The expense lines 3 to 14 and 17 of one property, each the amount the entity
 * deducts for 2025. Absent: none. Line 8 is the interest after any limit of the
 * entity's own Form 8990 (irs-8825-inst-2025::sec::line-8-interest::b01); line
 * 14 is the depreciation of the entity's own Form 4562 (::line-14-depreciation::b01);
 * line 17 is every other deduction, or the Schedule A (Form 8825) total for an
 * entity that files Schedule M-3 (::line-17-other-deductions::b01,
 * ::schedule-a-form-8825-rental-real::b01).
 */
export interface EntityRentalExpenses {
  advertising?: number;
  autoAndTravel?: number;
  cleaningAndMaintenance?: number;
  commissions?: number;
  insurance?: number;
  interest?: number;
  legalAndProfessionalFees?: number;
  realEstateTaxes?: number;
  repairs?: number;
  utilities?: number;
  wagesAndSalaries?: number;
  depreciation?: number;
  otherDeductions?: number;
}

export interface EntityRentalPropertyValue {
  /* Column (a): "the street address, city or town, and ZIP code", or the postal code and country abroad (irs-8825-inst-2025::sec::line-1::b01). */
  address: string;
  /* Column (b): a code 1 to 8 (::line-1::b02). */
  propertyType: number;
  /* Code 8, "Other": the description to "include ... with the code" (::line-1::b02). Required with code 8. */
  otherTypeDescription?: string;
  /* Column (c): "only required for partnerships and S corporations that have a Schedule M-3 filing requirement" (::line-1::b02). Absent: blank. */
  otherInformation?: EntityRentalOtherInfo[];
  /*
   * Column (d): days rented at fair market value; column (e): days of personal
   * use (::allowable-codes-for-other-information::b01). Each at most 365, and
   * together at most 365: 2025 has 365 days.
   */
  fairRentalDays: number;
  personalUseDays: number;
  /*
   * Asked when column (e) is above 0: true when lines 3 to 17 are what the
   * entity deducts after any section 280A limit ("For details, see section
   * 280A", ::allowable-codes-for-other-information::b01). An S corporation
   * deducts only the fair-rental share of a dwelling unit's expenses, and no
   * more than the rent when it used the unit as a residence (26 U.S.C.
   * 280A(c)(5), (e)); a partnership, which section 280A(a) does not name,
   * states its expenses whole. The engine does not figure the entity's limit,
   * so any other answer is asked again.
   */
  expensesAfterSection280A?: boolean;
  /* Line 2a, gross rents: 0 for a property with no rent in 2025. */
  grossRents: number;
  /* Line 2b, "other income related to rental real estate activity" (::line-2::b01). Absent: none. */
  otherIncome?: number;
  expenses: EntityRentalExpenses;
}

/* One line 22b row: a partnership, estate or trust whose Schedule K-1 to this entity shows rental real estate income or loss. */
export interface EntityRentalSource {
  name: string;
  ein: string;
  /* That K-1's net income (loss) from rental real estate activities: a part of line 22a. */
  netRentalIncome: number;
}

export interface EntityRentalEntityValue {
  /* The header: the partnership's or S corporation's name and EIN. */
  name: string;
  ein: string;
  /* Line 21: the entity's own Form 4797, Part II, line 17, from rental real estate. Absent: none. */
  form4797RentalGain?: number;
  /* Lines 22a and 22b. Absent: none. */
  passThroughSources?: EntityRentalSource[];
}

export interface EntityRentalPropertyFact {
  key: string;
  value: EntityRentalPropertyValue;
}

const ENTITY_RENTAL_CATEGORY = "rental";
const PROPERTY_PREFIX = "entity_rental.property.";

/* The one entity fact: the form's header and lines 21 and 22. */
export const ENTITY_RENTAL_ENTITY_KEY = "entity_rental.entity";

export function makeEntityRentalPropertyFactKey(propertySlug: string): string {
  return `${PROPERTY_PREFIX}${propertySlug}`;
}

export function isEntityRentalPropertyFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 3 && key.startsWith(PROPERTY_PREFIX) && parts[2] !== "";
}

/*
 * Every property, in the order its key was first recorded: the order of the
 * columns. A key recorded again keeps its column and takes the later value.
 */
export function getEntityRentalPropertyFacts(
  facts: ReadonlyArray<FactRow>,
): EntityRentalPropertyFact[] {
  const latest = new Map<string, EntityRentalPropertyValue>();
  facts
    .filter((row) => row.category === ENTITY_RENTAL_CATEGORY)
    .filter((row) => isEntityRentalPropertyFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as EntityRentalPropertyValue));
  return [...latest].map(([key, value]) => ({ key, value }));
}

/* The latest entity fact, or undefined. */
export function getEntityRentalEntityFact(
  facts: ReadonlyArray<FactRow>,
): EntityRentalEntityValue | undefined {
  const rows = facts.filter(
    (row) => row.category === ENTITY_RENTAL_CATEGORY && row.key === ENTITY_RENTAL_ENTITY_KEY,
  );
  return rows.at(-1)?.value as EntityRentalEntityValue | undefined;
}
