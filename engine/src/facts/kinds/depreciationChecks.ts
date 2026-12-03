/* The shape checks of the depreciation answers (depreciation.ts): amounts, dates and the closed lists. */

import {
  isAircraftAnswers,
  isEmployerVehicleAnswers,
  isListedPropertyType,
  isVehicleUse,
} from "./listedProperty.js";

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
    isOptionalBoolean(value.longProductionPeriodOrAircraft) &&
    isAmount(value.qualifiedProductionPropertyBasis) &&
    (value.sameYearExit === undefined || SAME_YEAR_EXITS.includes(value.sameYearExit as string)) &&
    (value.usedAcquisition === undefined ||
      USED_ACQUISITIONS.includes(value.usedAcquisition as string)) &&
    isListedAnswers(value)
  );
}

const USED_ACQUISITIONS: readonly string[] = ["qualifying", "not_qualifying"];
const SAME_YEAR_EXITS: readonly string[] = ["disposed", "converted_to_personal_use"];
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
    isOptionalBoolean(value.section168k9Business) &&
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
    isAmount(value.priorYearResearchAmortization) &&
    isAmount(value.californiaPriorYearDepreciation) &&
    isAmount(value.californiaPriorYearAmortization) &&
    isActivityAnswers(value)
  );
}
