/*
 * One fact per rental real estate or royalty property (Schedule E Part I), plus
 * three answers for the whole return. The taxpayer states these answers; Cade
 * records a property with the record-rental tool, whose schema checks the
 * amounts. readRentalFacts checks them again, because a fact can also be written
 * by hand. Form 8582 reads the passive activity answers.
 */

import { isExcludedHome } from "../../federal/rentals/dwellingUse.js";
import type { MethodChangeHold } from "./accountingMethodChange.js";
import type { BusinessInterestHold } from "./business.js";
import { isActivityDepreciation, type ActivityDepreciation } from "./depreciation.js";
import { isFarmVehicle, type FarmVehicle } from "./farm.js";

type FactRow = { key: string; value: unknown; category: string };

/* Schedule E line 1b, "Type of Property", codes 1–8. */
export type RentalPropertyType =
  | "single_family" // 1
  | "multi_family" // 2
  | "vacation_short_term" // 3
  | "commercial" // 4
  | "land" // 5
  | "royalties" // 6
  | "self_rental" // 7
  | "other"; // 8

/*
 * Schedule E lines 5–19, one amount each: the property's whole expenses for the
 * year. With personal-use days on line 2, Schedule E takes only the rental part
 * (irs-1040se-inst-2025::sec::line-2::b03; federal/schedule-e/personalUse.ts).
 */
export interface RentalExpenses {
  advertising?: number; // 5
  autoAndTravel?: number; // 6
  cleaningAndMaintenance?: number; // 7
  commissions?: number; // 8
  insurance?: number; // 9
  legalAndProfessional?: number; // 10
  managementFees?: number; // 11
  mortgageInterest?: number; // 12 (paid to banks, etc.)
  otherInterest?: number; // 13
  repairs?: number; // 14
  supplies?: number; // 15
  taxes?: number; // 16
  utilities?: number; // 17
  depreciationOrDepletion?: number; // 18 (Form 4562)
  other?: number; // 19
  otherDescription?: string; // 19 (list)
}

/*
 * How a royalty counts under the passive activity rules. Most royalties are
 * portfolio income (not on Form 8582). A royalty from a trade or business is
 * passive unless the owner materially participated in it.
 */
export type RoyaltyActivityKind = "portfolio" | "passive" | "nonpassive";

export interface RentalFactValue {
  /* Never stated: a Form 3115 change holds this activity's receiving lines (federal/3115/placement.ts). */
  methodChangeHold?: MethodChangeHold;
  /* Never stated: the business interest limit holds lines 12 and 13 (federal/rentals/interestLimit.ts). */
  interestLimitHold?: BusinessInterestHold;
  /* On a joint return, whose property it is. */
  owner?: "taxpayer" | "spouse" | "joint";
  /* Line 1b. */
  propertyType: RentalPropertyType;
  /* Line 1b, type 8: the statement that describes the property. */
  otherTypeDescription?: string;
  /* Line 1a. A royalty property may have no street address. */
  address?: { street: string; city: string; state: string; zip: string };
  /* Line 2: days rented at fair rental value, and days of personal use. */
  fairRentalDays?: number;
  personalUseDays?: number;
  /*
   * Days rented at a fair rental on which the owner also used the unit
   * personally: counted in fairRentalDays only, and added to the personal use
   * for the home test (irs-pub-527-2025::sec::dividing-expenses::b02). Absent: none.
   */
  personalUseOnRentalDays?: number;
  /*
   * Days of personalUseDays the unit was the main home before or after renting
   * it for 12 months or more (or until it was sold): personal use for dividing
   * the expenses, not for the home test
   * (irs-pub-527-2025::sec::dwelling-unit-used-as-a-home::b05). Absent: none.
   */
  mainHomeDays?: number;
  /*
   * Line 2: the spouses elect to treat it as a qualified joint venture. Each
   * spouse reports an interest as a separate property (owner taxpayer or spouse)
   * and checks the box on each (irs-1040se-inst-2025::sec::qualified-joint-venture-qjv::b02).
   */
  qualifiedJointVenture?: boolean;
  /*
   * With the QJV election: each spouse materially participated in the rental
   * business on their own, not only through the other spouse's work
   * (section 761(f)(2)(B), "without regard to paragraph (5)" of section 469(h)).
   */
  bothSpousesMateriallyParticipated?: boolean;
  /* Line 3. */
  rentsReceived?: number;
  /* Line 4. */
  royaltiesReceived?: number;
  expenses?: RentalExpenses;
  /*
   * Line 6's vehicles: each one's miles, its standard mileage rate or actual
   * expenses, and its Form 4562 Part V answers (the farm's FarmVehicle). Any
   * auto expense needs Part V (irs-1040se-inst-2025::sec::line-6::b02), so a
   * line 6 amount with this unstated asks for it (federal/rentals/vehicles.ts).
   * Empty: line 6 is travel with no vehicle. Line 6 adds each standard-mileage
   * vehicle's miles at 70 cents and its parking and tolls to autoAndTravel.
   */
  vehicles?: FarmVehicle[];
  /* Form 4562 line 24a, for the vehicles: evidence supports the business use claimed. */
  vehicleEvidence?: boolean;
  /* Form 4562 line 24b: the evidence is written. Asked after a Yes on line 24a. */
  vehicleEvidenceWritten?: boolean;
  /* Line 18 through Form 4562 (assets placed in service in 2025); expenses.depreciationOrDepletion is then left out. */
  depreciation?: ActivityDepreciation;
  /*
   * FTB 3885A: California's depreciation and amortization for the amount in
   * expenses.depreciationOrDepletion (line 18), when that amount is stated without the Form
   * 4562 answers. California's can differ: it allows no special depreciation
   * allowance and a smaller section 179 deduction
   * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01). Asked
   * on a Form 540 return when the federal amount is above 0; the same amount
   * when California's does not differ. Schedule CA (540) takes the difference.
   */
  californiaDepreciation?: number;
  /* Form 8582: the owner actively participated (the $25,000 special allowance). */
  activeParticipation?: boolean;
  /* Form 8582 and Schedule E line 43: the owner materially participated. */
  materiallyParticipated?: boolean;
  /*
   * A self-rental (propertyType self_rental): the business that rents the
   * property trades in financial instruments or commodities. Its net rental
   * income then stays in net investment income: "the nonpassive trade or
   * business can't be a business trading in financial instruments or
   * commodities" (irs-8960-inst-2025::sec::special-rules-for-certain-rental-income::b02).
   * Absent: it does not.
   */
  lesseeTradesFinancialInstruments?: boolean;
  /* Schedule E line 21 and Form 6198: all of the investment is at risk. */
  allInvestmentAtRisk?: boolean;
  /* Form 8582: losses from this activity not allowed in earlier years. */
  priorYearUnallowedLoss?: number;
  /*
   * A dwelling unit used as a home (section 280A(c)(5)): last year's Pub. 527
   * Worksheet 5-1 line 7a, the operating expenses carried to this year (line 4d).
   */
  priorYearHomeOperatingCarryover?: number;
  /* The same worksheet's line 7b: casualty losses and depreciation carried to this year (line 6c). */
  priorYearHomeDepreciationCarryover?: number;
  /* Form 8582 Part IV column (c): the owner also actively participated in the year that loss arose. */
  activeParticipationWhenLossArose?: boolean;
  /* Form 8582: the average period of customer use, in days (a stay of 7 days or less is not a rental activity). */
  averageCustomerUseDays?: number;
  /*
   * Form 8582 exception 1b, asked with an average customer use of 8 to 30
   * days: significant personal services, performed by individuals, were
   * provided in making the property available (daily cleaning, meals, a
   * concierge; not the cleaning between stays). Then it is not a rental
   * activity (irs-8582-inst-2025::sec::rental-activities::b01, b02).
   */
  significantPersonalServices?: boolean;
  /*
   * Form 8582 exceptions 2 to 5, when one applies: the property is not a rental
   * activity (irs-8582-inst-2025::sec::rental-activities::b02–b05). Absent: none applies.
   */
  rentalActivityException?: RentalActivityException;
  /* Form 8582: the owner sold or disposed of the entire interest this year. */
  disposedOfEntirely?: boolean;
  /* Royalties only: how the royalty counts under the passive activity rules. */
  royaltyActivity?: RoyaltyActivityKind;
  /* Form 8995-A: the property is a trade or business for the QBI deduction. */
  qualifiedBusiness?: boolean;
  /*
   * Form 8960 line 4b: the property is a section 162 trade or business. Not the
   * QBI answer, which can be yes through the Rev. Proc. 2019-38 safe harbor alone.
   */
  tradeOrBusiness?: boolean;
  /* Form 8995-A: a specified service trade or business. */
  specifiedService?: boolean;
  /* Form 8995-A line 4: W-2 wages paid for the property. */
  w2WagesPaid?: number;
  /* Form 8995-A line 7: UBIA of qualified property. */
  qualifiedPropertyUbia?: number;
}

const RENTAL_CATEGORY = "rental";
const PROPERTY_PREFIX = "rental.property.";

/* Answers for the whole return, category rental. */
export const RENTAL_KEYS = {
  /* Schedule E line A: made payments that would require Form 1099 (boolean). */
  paymentsRequire1099: "rental.payments_require_1099",
  /* Schedule E line B: filed the required Forms 1099 (boolean). */
  filedRequired1099s: "rental.filed_required_1099s",
  /*
   * The taxpayer, or on a joint return the spouse, qualified as a real estate
   * professional (Schedule E line 43; Form 8582 instructions) (boolean).
   */
  realEstateProfessional: "rental.real_estate_professional",
} as const;

/*
 * The key holds an id that Cade chooses once for the property (record-rental),
 * not its address, so a correction to any field updates the same fact.
 */
export function makeRentalFactKey(propertyId: string): string {
  return `${PROPERTY_PREFIX}${propertyId}`;
}

/*
 * Form 8582's exceptions 2 to 5 (irs-8582-inst-2025::sec::rental-activities::b02–b05):
 * - extraordinary_services: extraordinary personal services, the customers' use
 *   incidental to the services (a hospital room, a boarding school dormitory);
 * - incidental: the rental is incidental to holding the property for investment
 *   or to a trade or business (gross rent under 2% of the smaller of unadjusted
 *   basis and fair market value, with the other tests of exception 3);
 * - business_hours: made available during defined business hours for
 *   nonexclusive use by various customers;
 * - owner_capacity: provided to a nonrental activity of a partnership, S
 *   corporation or joint venture in the owner's capacity as an owner.
 */
export type RentalActivityException =
  "extraordinary_services" | "incidental" | "business_hours" | "owner_capacity";

const RENTAL_ACTIVITY_EXCEPTIONS: readonly string[] = [
  "extraordinary_services",
  "incidental",
  "business_hours",
  "owner_capacity",
];

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

export function isRentalFactKey(key: string): boolean {
  return key.startsWith(PROPERTY_PREFIX) && key.split(".").length === 3;
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isDays = (value: unknown): boolean =>
  value === undefined || (Number.isInteger(value) && (value as number) >= 0);

const AMOUNT_FIELDS = [
  "rentsReceived",
  "royaltiesReceived",
  "priorYearUnallowedLoss",
  "priorYearHomeOperatingCarryover",
  "priorYearHomeDepreciationCarryover",
  "w2WagesPaid",
  "qualifiedPropertyUbia",
  "californiaDepreciation",
] as const;

function isRental(value: unknown): value is RentalFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fields = value as Record<string, unknown>;
  const expenses = (fields.expenses ?? {}) as Record<string, unknown>;
  const { otherDescription, ...expenseAmounts } = expenses;
  return (
    typeof fields.propertyType === "string" &&
    AMOUNT_FIELDS.every((field) => isAmount(fields[field])) &&
    isDays(fields.fairRentalDays) &&
    isDays(fields.personalUseDays) &&
    isDays(fields.personalUseOnRentalDays) &&
    isDays(fields.mainHomeDays) &&
    isAmount(fields.averageCustomerUseDays) &&
    isOptionalBoolean(fields.significantPersonalServices) &&
    (fields.rentalActivityException === undefined ||
      RENTAL_ACTIVITY_EXCEPTIONS.includes(String(fields.rentalActivityException))) &&
    typeof expenses === "object" &&
    (otherDescription === undefined || typeof otherDescription === "string") &&
    Object.values(expenseAmounts).every(isAmount) &&
    isActivityDepreciation(fields.depreciation) &&
    (fields.vehicles === undefined ||
      (Array.isArray(fields.vehicles) &&
        fields.vehicles.every(
          (vehicle) => typeof vehicle === "object" && vehicle !== null && isFarmVehicle(vehicle),
        )))
  );
}

/* Each rental fact whose amounts are numbers; a malformed one is left out and listed. */
export function readRentalFacts(facts: ReadonlyArray<FactRow>): {
  properties: Array<{ key: string; value: RentalFactValue }>;
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (fact) => fact.category === RENTAL_CATEGORY && isRentalFactKey(fact.key),
  );
  return {
    properties: rows
      .filter((row) => isRental(row.value))
      .map((row) => ({ key: row.key, value: row.value as RentalFactValue })),
    malformedKeys: rows.filter((row) => !isRental(row.value)).map((row) => row.key),
  };
}

export type RentalOwner = "taxpayer" | "spouse" | "joint";

export function rentalOwnerOf(property: RentalFactValue): RentalOwner {
  return property.owner ?? "taxpayer";
}

/*
 * The properties on this return. Filing jointly, every property. On any other
 * status, only the taxpayer's: a spouse's property belongs on the spouse's
 * return, and its key is in spouseKeys so a form can wait on it. A jointly
 * owned property on a separate return needs the taxpayer's share, which the
 * fact does not hold: it is listed in spouseKeys too. A home rented fewer than
 * 15 days is on no return: its rent is not income and its rental expenses are
 * not deductions (section 280A(g); irs-1040se-inst-2025::sec::line-2::b02).
 * Forms read rentalsOnReturn (activitiesOnReturn.ts), which adds the return's
 * depreciation scope.
 */
export function statedRentalsOnReturn(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): {
  properties: Array<{ key: string; value: RentalFactValue }>;
  spouseKeys: string[];
  malformedKeys: string[];
} {
  const read = readRentalFacts(facts);
  const properties = read.properties.filter((property) => !isExcludedHome(property.value));
  const { malformedKeys } = read;
  const offReturn = (property: { value: RentalFactValue }) =>
    !joint && rentalOwnerOf(property.value) !== "taxpayer";
  return {
    properties: properties.filter((property) => !offReturn(property)),
    spouseKeys: properties.filter(offReturn).map((property) => property.key),
    malformedKeys,
  };
}
