/*
 * Depreciation and amortization answers for one business or rental activity:
 * what Form 4562 and form FTB 3885A read. The taxpayer states them; Cade records
 * them inside the business fact (record-business) or the rental fact
 * (record-rental), as `depreciation`. Federal and California amounts are the
 * same unless a California field says otherwise.
 */

import {
  isAircraftAnswers,
  isEmployerVehicleAnswers,
  isListedPropertyType,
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
  /* For property acquired after January 19, 2025: the election to take 40% instead of 100%. */
  elected40PercentAllowance?: boolean;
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
  /* FTB 3885A line 5: California depreciation for assets placed in service before 2025, when it differs from priorYearMacrs. */
  californiaPriorYearDepreciation?: number;
  /* FTB 3885A line 11: California amortization of costs that began before 2025, when it differs from priorYearAmortization. */
  californiaPriorYearAmortization?: number;
}

/*
 * The engine's reading of an activity's answers: the stated ones, plus what
 * it adds from the rest of the return (activitiesOnReturn.ts). Never stated.
 */
export interface ScopedDepreciation extends ActivityDepreciation {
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

const RECOVERY_CLASSES: readonly string[] = [
  "3_year",
  "5_year",
  "7_year",
  "10_year",
  "15_year",
  "20_year",
  "25_year",
  "residential_rental",
  "nonresidential_real",
  "50_year",
];
const METHODS: readonly string[] = ["200DB", "150DB", "SL"];
const CONVENTIONS: readonly string[] = ["HY", "MQ", "MM"];

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isDigits = (part: string, length: number): boolean =>
  part.length === length && [...part].every((char) => char >= "0" && char <= "9");

/* A YYYY-MM-DD date. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const [year, month, day, ...rest] = value.split("-");
  return (
    rest.length === 0 &&
    isDigits(year ?? "", 4) &&
    isDigits(month ?? "", 2) &&
    isDigits(day ?? "", 2) &&
    Number(month) >= 1 &&
    Number(month) <= 12 &&
    Number(day) >= 1 &&
    Number(day) <= 31
  );
}

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

function isAsset(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.description === "string" &&
    isIsoDate(value.placedInService) &&
    typeof value.cost === "number" &&
    isAmount(value.cost) &&
    isAmount(value.businessUsePercent) &&
    ((value.businessUsePercent as number | undefined) ?? 100) <= 100 &&
    RECOVERY_CLASSES.includes(value.recoveryClass as string) &&
    METHODS.includes(value.method as string) &&
    CONVENTIONS.includes(value.convention as string) &&
    isAmount(value.section179Elected) &&
    isAmount(value.californiaBasis) &&
    isAmount(value.californiaSection179Elected) &&
    isOptionalBoolean(value.acquiredAfterJanuary19) &&
    isOptionalBoolean(value.electedOutOfSpecialAllowance) &&
    isOptionalBoolean(value.elected40PercentAllowance) &&
    isOptionalBoolean(value.listedProperty) &&
    isOptionalBoolean(value.qualifiedRealProperty) &&
    (value.usedAcquisition === undefined ||
      USED_ACQUISITIONS.includes(value.usedAcquisition as string)) &&
    isListedAnswers(value)
  );
}

const USED_ACQUISITIONS: readonly string[] = ["qualifying", "not_qualifying"];
const ADS_USES: readonly string[] = ["required", "elected"];
const isPercent = (value: unknown): boolean =>
  isAmount(value) && ((value as number | undefined) ?? 0) <= 100;

/* The ADS, section 263A and Part V answers of an asset. */
function isListedAnswers(value: Record<string, unknown>): boolean {
  const period = value.adsRecoveryPeriod;
  return (
    (value.ads === undefined || ADS_USES.includes(value.ads as string)) &&
    (period === undefined || period === "no_class_life" || (isAmount(period) && period !== 0)) &&
    isAmount(value.section263aInterest) &&
    isAmount(value.section263aOther) &&
    isListedPropertyType(value.listedPropertyType) &&
    isPercent(value.investmentUsePercent) &&
    isVehicleUse(value.vehicleUse) &&
    isOptionalBoolean(value.providedToEmployees) &&
    isAmount(value.priorSpecialAllowance) &&
    isAmount(value.priorDepreciation) &&
    isOptionalBoolean(value.qualifiedUseOver50InEarlierYear)
  );
}

const isSignedAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value));

/* The activity's Part I, II and V answers beside its lists. */
function isActivityAnswers(value: Record<string, unknown>): boolean {
  return (
    // Line 11's business income can be a loss; the form enters it as zero.
    isSignedAmount(value.section179BusinessIncome) &&
    isAmount(value.spouseSection179Cost) &&
    isPercent(value.section179LimitSharePercent) &&
    isOptionalBoolean(value.lessorSection179Exception) &&
    isAmount(value.section179Allocation) &&
    isAmount(value.section168f1Depreciation) &&
    isAmount(value.otherDepreciation) &&
    isOptionalBoolean(value.generalAssetAccountElection) &&
    isOptionalBoolean(value.listedPropertyEvidence) &&
    isOptionalBoolean(value.listedPropertyEvidenceWritten) &&
    isAircraftAnswers(value.aircraft) &&
    isEmployerVehicleAnswers(value.employerVehicleAnswers)
  );
}

function isAmortizedCost(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.description === "string" &&
    isIsoDate(value.beginsOn) &&
    typeof value.amount === "number" &&
    isAmount(value.amount) &&
    typeof value.codeSection === "string" &&
    typeof value.periodMonths === "number" &&
    Number.isInteger(value.periodMonths) &&
    value.periodMonths > 0 &&
    isAmount(value.californiaAmount)
  );
}

const isListOf = (value: unknown, check: (entry: unknown) => boolean): boolean =>
  value === undefined || (Array.isArray(value) && value.every(check));

/* Undefined, or an activity's depreciation answers whose amounts and dates are well formed. */
export function isActivityDepreciation(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (
    isListOf(value.assets, isAsset) &&
    isListOf(value.amortizedCosts, isAmortizedCost) &&
    isAmount(value.priorYearMacrs) &&
    isAmount(value.section179Carryover) &&
    isAmount(value.priorYearAmortization) &&
    isAmount(value.californiaPriorYearDepreciation) &&
    isAmount(value.californiaPriorYearAmortization) &&
    isActivityAnswers(value)
  );
}
