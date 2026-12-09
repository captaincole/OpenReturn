/*
 * Depreciation and amortization answers for one business or rental activity:
 * what Form 4562 and form FTB 3885A read. The taxpayer states them; Cade records
 * them inside the business fact (record-business) or the rental fact
 * (record-rental), as `depreciation`. Federal and California amounts are the
 * same unless a California field says otherwise.
 */

import { isActivityDepreciation, isIsoDate } from "./depreciationChecks.js";
import {
  isVehicleUse,
  type AircraftAnswers,
  type EmployerVehicleAnswers,
  type ListedPropertyType,
  type VehicleUse,
} from "./listedProperty.js";

export type {
  AircraftAnswers,
  EmployerVehicleAnswers,
  ListedPropertyType,
  VehicleUse,
} from "./listedProperty.js";

/* Form 4562 lines 19a–19j: the General Depreciation System classes. */
export type RecoveryClass =
  | "3_year"
  | "5_year"
  | "7_year"
  | "10_year"
  | "15_year"
  | "20_year"
  | "25_year"
  | "residential_rental"
  | "nonresidential_real"
  | "50_year";

/* Form 4562 column (f): 200% or 150% declining balance, or straight line. */
export type DepreciationMethod = "200DB" | "150DB" | "SL";

/* Form 4562 column (e): half-year, mid-quarter or mid-month. */
export type DepreciationConvention = "HY" | "MQ" | "MM";

/*
 * Form 4562 Section C (lines 20a–20e): the asset is depreciated under the
 * Alternative Depreciation System, because a rule requires it or by election
 * (irs-4562-inst-2025::sec::section-c::b01–b02). Required ADS property takes no
 * special allowance (::line-14::b09).
 */
export type AdsUse = "required" | "elected";

/* How an asset placed in service in 2025 left the business in 2025 (DepreciableAsset.sameYearExit). */
export type SameYearExit = "disposed" | "converted_to_personal_use";

/* How used property was acquired: whether it meets section 168(k)(2)(E)(ii) (DepreciableAsset.usedAcquisition). */
export type UsedAcquisition = "qualifying" | "not_qualifying";

/*
 * One asset placed in service during 2025 (Form 4562 Parts I–III, FTB 3885A
 * line 3), or listed property of any year (Part V).
 */
export interface DepreciableAsset {
  description: string;
  /* YYYY-MM-DD, in 2025. An older asset is part of priorYearMacrs, unless it is listed property (Part V). */
  placedInService: string;
  /* Cost or other basis, before the business-use share. */
  cost: number;
  /* Business or investment use, in percent; 100 when absent. */
  businessUsePercent?: number;
  recoveryClass: RecoveryClass;
  method: DepreciationMethod;
  convention: DepreciationConvention;
  /* Form 4562 line 6 column (c): the part of the cost elected as a section 179 expense. */
  section179Elected?: number;
  /*
   * Nonresidential real property with a section 179 election: it is qualified
   * real property, a roof, heating, ventilation or air-conditioning property,
   * fire protection and alarm systems or security systems added to the building
   * after the building was first placed in service (section 179(e),
   * irs-4562-inst-2025::sec::section-179-property::b03). Asked only for such an election.
   */
  qualifiedRealProperty?: boolean;
  /*
   * Used property, first used by someone else (line 14's original use test,
   * section 168(k)(2)(A)(ii)): "qualifying" when the taxpayer bought it from an
   * unrelated seller, with a cost basis, and had not used it before
   * (section 168(k)(2)(E)(ii)); "not_qualifying" for other used property (from
   * a related person, by gift or inheritance, with a basis carried over, or used
   * by the taxpayer before). Absent: the asset's first use began with the
   * taxpayer, also when it was bought new for personal use
   * (cfr-26-2025::sec::s1.168(k)-2::b-3-ii-B-1).
   */
  usedAcquisition?: UsedAcquisition;
  /* Acquired after January 19, 2025 (the 100% special allowance). Asked only for an asset placed in service after that date. */
  acquiredAfterJanuary19?: boolean;
  /* The taxpayer elected out of the special depreciation allowance for this asset's class. */
  electedOutOfSpecialAllowance?: boolean;
  /*
   * The election to take 40% instead of 100% (60% for long production period
   * property and certain aircraft). It is made for the tax year
   * (usc-26-2025::sec::s168::k-10-A): an election on one asset covers all the
   * return's qualified property acquired after January 19, 2025 (federal/4562/classElections.ts).
   */
  elected40PercentAllowance?: boolean;
  /*
   * Property with a long production period (section 168(k)(2)(B): a recovery
   * period of at least 10 years or transportation property, subject to section
   * 263A, with a production period over 1 year and a cost over $1,000,000) or
   * certain noncommercial aircraft (section 168(k)(2)(C)): its phased-down
   * special allowance is 60%, not 40% (irs-4562-inst-2025::sec::line-14::b03).
   * Absent: neither.
   */
  longProductionPeriodOrAircraft?: boolean;
  /*
   * Nonresidential real property: the part of its depreciable basis the
   * taxpayer designates as qualified production property under section 168(n)
   * (irs-4562-inst-2025::sec::qualified-production-property::b01): used as an
   * integral part of manufacturing, production or refining, construction begun
   * after January 19, 2025, placed in service after July 4, 2025. Absent: none.
   */
  qualifiedProductionPropertyBasis?: number;
  /*
   * The asset left the business in 2025, the year it was placed in service:
   * sold or otherwise disposed of, or converted to personal use (treated as a
   * disposition, cfr-26-2025::sec::s1.168(i)-4::c). No depreciation is allowed
   * for it (cfr-26-2025::sec::s1.168(d)-1::b-3-ii) and it takes no special
   * allowance (irs-4562-inst-2025::sec::line-14::b09). Absent: still in use.
   */
  sameYearExit?: SameYearExit;
  /* Depreciated under ADS (Form 4562 line 20, or line 27 for listed property used 50% or less). */
  ads?: AdsUse;
  /*
   * The ADS recovery period in years (Pub. 946 Appendix B, the ADS column):
   * line 20a column (d) for personal property, and the line 27 period of listed
   * property; "no_class_life" puts the asset on line 20b (12 years). Real
   * property, water utility property and railroad gradings have fixed periods.
   */
  adsRecoveryPeriod?: number | "no_class_life";
  /* Form 4562 line 23a: the part of the basis that is interest capitalized under section 263A(f). */
  section263aInterest?: number;
  /* Form 4562 line 23b: the part of the basis that is other costs capitalized under section 263A. */
  section263aOther?: number;
  /* Listed property (a car, Part V). */
  listedProperty?: boolean;
  /* Part V: which kind of listed property it is. */
  listedPropertyType?: ListedPropertyType;
  /* Part V column (c) less the qualified business use (lines-26-and-27::b01): the investment use, in percent. */
  investmentUsePercent?: number;
  /* Part V Section B (lines 30–36) for a vehicle. */
  vehicleUse?: VehicleUse;
  /* The vehicle is provided to employees: Section C's answers can excuse it from Section B. */
  providedToEmployees?: boolean;
  /* Listed property placed in service before 2025: the special allowance taken in its first year. */
  priorSpecialAllowance?: number;
  /* Listed property placed in service before 2025: the depreciation taken before 2025, apart from section 179 and the special allowance. */
  priorDepreciation?: number;
  /* Listed property placed in service before 2025 and used 50% or less in 2025: it was used more than 50% in an earlier year (recapture, Form 4797). */
  qualifiedUseOver50InEarlierYear?: boolean;
  /* FTB 3885A: the California basis, when it differs from cost times business use. */
  californiaBasis?: number;
  /* FTB 3885A Tangible Property Expense Worksheet line 6 column (c): the California section 179 election. */
  californiaSection179Elected?: number;
}

/* One cost whose amortization begins in 2025 (Form 4562 line 42, FTB 3885A line 9). */
export interface AmortizedCost {
  description: string;
  /* YYYY-MM-DD: the date the amortization period begins, in 2025. */
  beginsOn: string;
  /* Column (c): the amortizable amount. */
  amount: number;
  /* Column (d): the Code section, as the taxpayer states it. */
  codeSection: string;
  /* Column (e): the amortization period, in months. */
  periodMonths: number;
  /* FTB 3885A line 9 column (c): the California amortizable amount, when it differs. */
  californiaAmount?: number;
  /*
   * FTB 3885A line 9 column (e): the California amortization period in months,
   * when it differs from periodMonths; "deducted" when California deducts the
   * whole cost in 2025. Asked of every research or experimental cost (Code
   * section 174 or 174A): California applies section 174 as it read on
   * January 1, 2015 (ca-rtc-2025::sec::s17201.1::a), which allowed a deduction
   * or a period of 60 months or more (state/ca/3885a/amortization.ts).
   */
  californiaPeriodMonths?: number | "deducted";
}

export interface ActivityDepreciation {
  /* Assets placed in service in 2025. */
  assets?: DepreciableAsset[];
  /* Form 4562 line 17: MACRS deductions for assets placed in service before 2025. */
  priorYearMacrs?: number;
  /* Form 4562 line 10: the section 179 deduction carried over from 2024 (2024 Form 4562 line 13). */
  section179Carryover?: number;
  /*
   * Form 4562 line 11: the taxable income from every trade or business the
   * taxpayer (and, filing jointly, the spouse) actively conducted, figured
   * without the section 179 deduction, the deduction for half of
   * self-employment tax or a net operating loss, plus wages (Form 1040 line 1a).
   * Below zero is entered as zero (irs-4562-inst-2025::sec::line-11::b01).
   */
  section179BusinessIncome?: number;
  /* Married filing separately: the cost of the spouse's section 179 property placed in service in 2025 (line 2). */
  spouseSection179Cost?: number;
  /* Married filing separately: this spouse's elected share of the line 5 limit, in percent; 50 when absent (line-5::b01). */
  section179LimitSharePercent?: number;
  /*
   * A rental that elects section 179: the owner, a lessor who is not a
   * corporation, meets section 179(d)(5): the owner made the property, or each
   * lease (renewals included) is shorter than half the property's class life
   * and, in the first 12 months, the business deductions for the property
   * (rent and reimbursed amounts left out) were more than 15% of its rental
   * income (irs-4562-inst-2025::sec::specific-instructions::b01). Asked only
   * for a rental that is a trade or business and elects section 179.
   */
  lessorSection179Exception?: boolean;
  /*
   * Two or more activities with a section 179 deduction or carryover: this
   * activity's line 12, the part of the "Summary" Form 4562 line 12 the
   * taxpayer allocates to it (irs-4562-inst-2025::sec::line-12::b01). Asked
   * only when the Summary line 12 is less than the activities' elected costs
   * and carryovers.
   */
  section179Allocation?: number;
  /* Form 4562 line 15: depreciation of property under a section 168(f)(1) election (a method not based on years). */
  section168f1Depreciation?: number;
  /* Form 4562 line 16: other depreciation (ACRS, property placed in service before 1981, income forecast, intangibles). */
  otherDepreciation?: number;
  /* Form 4562 line 18: the election to group 2025 assets into general asset accounts. */
  generalAssetAccountElection?: boolean;
  /* Form 4562 line 24a: evidence supports the business or investment use claimed for listed property. */
  listedPropertyEvidence?: boolean;
  /* Form 4562 line 24b: the evidence is written. */
  listedPropertyEvidenceWritten?: boolean;
  /* Form 4562 line 24c: the aircraft owned, leased or chartered during the year. */
  aircraft?: AircraftAnswers;
  /* Form 4562 lines 37–41, for an activity that provides vehicles to its employees. */
  employerVehicleAnswers?: EmployerVehicleAnswers;
  /* Costs whose amortization begins in 2025. */
  amortizedCosts?: AmortizedCost[];
  /* Form 4562 line 43: amortization of costs that began before 2025. */
  priorYearAmortization?: number;
  /*
   * The part of priorYearAmortization that is research or experimental
   * expenditures (former section 174, section 174A, or the section 59(e)
   * 10-year election): it must be reported on Form 4562 line 43 even when
   * nothing else requires the form (irs-4562-inst-2025::sec::line-43::b01). Absent: none.
   */
  priorYearResearchAmortization?: number;
  /*
   * The activity is a trade or business of section 168(k)(9): a regulated
   * public utility (section 163(j)(7)(A)(iv)), or a business with floor plan
   * financing interest taken into account under section 163(j)(1)(C). Its
   * property is not qualified property for the special allowance
   * (irs-4562-inst-2025::sec::line-14::b09). Absent: neither.
   */
  section168k9Business?: boolean;
  /* FTB 3885A line 5: California depreciation for assets placed in service before 2025, when it differs from priorYearMacrs. */
  californiaPriorYearDepreciation?: number;
  /* FTB 3885A line 11: California amortization of costs that began before 2025, when it differs from priorYearAmortization. */
  californiaPriorYearAmortization?: number;
}

/*
 * A 2025 asset as the engine reads it: the stated answers, plus the amounts
 * other forms take off its basis (activitiesOnReturn.ts). Never stated.
 */
export interface ScopedAsset extends DepreciableAsset {
  /*
   * Credits and deductions of Forms 7205, 8882, 8900 and 8908 allocable to the
   * asset: subtracted from the business-use basis, after the business-use
   * percentage (irs-4562-inst-2025::sec::line-14::b10). Federal and California
   * read it (businessBasis).
   */
  basisReduction?: number;
  /*
   * Federal only: the credit of the Form 3468 or Form 8911 property that names
   * this asset, as section 50(c) or 30C(e)(1) lowers the basis (half of an
   * energy or clean electricity investment credit; federal/4562/creditBasis.ts).
   */
  creditBasisReduction?: number;
  /* Why the asset is not qualified property for the special allowance, from the activity (section 168(k)(9)). */
  notQualifiedProperty?: string;
}

/*
 * The asset a credit property is depreciated as: the business or rental fact
 * and the 2025 asset's description, or "none" when no Form 4562 asset of the
 * return holds it (federal/4562/creditBasis.ts).
 */
export type DepreciationAssetLink = { activityKey: string; asset: string } | "none";

/* A vehicle Form 4562 does not depreciate: columns (a) to (c) of Section A and its Section B. */
export interface VehicleOnOtherForm {
  description?: string;
  /* YYYY-MM-DD. */
  placedInService?: string;
  use?: VehicleUse;
}

/*
 * The return's elections that cover a class of property, or the year
 * (federal/4562/classElections.ts): every activity and Form 2106 vehicle.
 */
export interface ClassElections {
  /* Classes elected out of the special allowance (section 168(k)(7)). */
  electedOut: RecoveryClass[];
  /* The section 168(k)(10) election to take 40% (or 60%) instead of 100%. */
  elected40Percent: boolean;
  /* Classes whose 2025 assets state different methods (section 168(b)(5)): the answers conflict. */
  mixedMethods: RecoveryClass[];
}

/*
 * The engine's reading of an activity's answers: the stated ones, plus what
 * it adds from the rest of the return (activitiesOnReturn.ts). Never stated.
 */
export interface ScopedDepreciation extends ActivityDepreciation {
  assets?: ScopedAsset[];
  /* The return's class and year elections; absent, the activity's own (classElections.ts). */
  classElections?: ClassElections;
  /*
   * The Form 3468 and Form 8911 properties whose credit lowers an asset's
   * basis (creditBasis.ts): the facts Form 4562 waits for (a link to an asset,
   * or the credit), and why a credit cannot be placed.
   */
  creditBasis?: { waiting: string[]; gap?: string };
  /*
   * A deduction for vehicles reported on a form other than Schedule C (a
   * farm's Schedule F line 10): Form 4562 files for them, with lines 24a and
   * 24b, columns (a) to (c) of Section A and Section B
   * (irs-4562-inst-2025::sec::who-must-file::b01; federal/4562/partV.ts). Present, even empty, when such a deduction exists.
   */
  vehiclesOnOtherForm?: VehicleOnOtherForm[];
  /* Why the activity's stated depreciation cannot be placed on Form 4562's lines (a farm's line 14 with 2025 property). */
  statedDepreciationGap?: string;
  /* Another activity on the return also places personal property in service in 2025: the mid-quarter test spans them. */
  personalPropertyInOtherActivities?: boolean;
  /*
   * Another activity on the return also has a section 179 election or
   * carryover: Part I is a "Summary" Form 4562 (federal/4562/summary.ts), and
   * this activity's line 12 is its part of the Summary line 12: undefined while
   * an answer waits, or a gap with its reason.
   */
  section179Summary?: { line12: number | undefined; gap?: string };
  /*
   * A Schedule E rental: the owner is a lessor, and the rental's section 162
   * answer (RentalFactValue.tradeOrBusiness); property held for investment is
   * not section 179 property (irs-4562-inst-2025::sec::section-179-property::b02).
   */
  rental?: { tradeOrBusiness: boolean | undefined };
  /* Why the activity's Form 7205 deduction or its basis reduction cannot be placed (federal/7205/figures.ts): its depreciation lines are a gap. */
  section179dGap?: string;
  /* A Form 8594 purchase whose allocation the engine cannot carry to this activity's assets (federal/8594/figures.ts). */
  acquisitionGap?: string;
  /* A Form 3115 adjustment the engine cannot place on this activity's schedule (federal/3115/placement.ts). */
  methodChangeGap?: string;
}

/* Personal property (not mid-month real property) placed in service in 2025: what the mid-quarter test counts. */
export function placesPersonalProperty(depreciation: ActivityDepreciation | undefined): boolean {
  // Listed property of an earlier year (Part V) is not placed in service in 2025.
  return (depreciation?.assets ?? []).some(
    (asset) => asset.convention !== "MM" && asset.placedInService.startsWith("2025-"),
  );
}

/*
 * A car or truck a farm (Schedule F line 10) or a rental (Schedule E line 6)
 * used; Form 4562 Part V reads its columns (a) to (c) and Section B
 * (irs-4562-inst-2025::sec::who-must-file::b01).
 */
export interface FarmVehicle {
  businessMiles: number;
  /* True when the line uses the standard mileage rate for this vehicle; false for actual expenses. */
  standardMileageRate: boolean;
  parkingAndTolls?: number;
  /* Form 4562 line 26 or 27 column (a): "2022 Ford F-150". */
  description?: string;
  /* Column (b), YYYY-MM-DD: the date placed in service. */
  placedInService?: string;
  /* Lines 30 to 36 (Section B); its business miles are this vehicle's businessMiles. */
  use?: Omit<VehicleUse, "businessMiles">;
}

/* The vehicle as Form 4562 Part V shows it: columns (a) to (c) and Section B (federal/4562/partV.ts). */
export const vehicleOnOtherForm = (vehicle: FarmVehicle): VehicleOnOtherForm => ({
  description: vehicle.description,
  placedInService: vehicle.placedInService,
  use: vehicle.use && { ...vehicle.use, businessMiles: vehicle.businessMiles },
});

/* A vehicle of a farm, or of a rental (rental.ts), that its fact may hold. */
export const isFarmVehicle = (entry: Record<string, unknown>) =>
  typeof entry.businessMiles === "number" &&
  Number.isFinite(entry.businessMiles) &&
  entry.businessMiles >= 0 &&
  typeof entry.standardMileageRate === "boolean" &&
  (entry.parkingAndTolls === undefined ||
    (typeof entry.parkingAndTolls === "number" &&
      Number.isFinite(entry.parkingAndTolls) &&
      entry.parkingAndTolls >= 0)) &&
  (entry.description === undefined || typeof entry.description === "string") &&
  (entry.placedInService === undefined || isIsoDate(entry.placedInService)) &&
  (entry.use === undefined || isVehicleUse({ ...(entry.use as object), businessMiles: 0 }));

export { isActivityDepreciation, isIsoDate };
