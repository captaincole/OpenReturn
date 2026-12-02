/*
 * Form 4562 Part V answers: listed property (vehicles, aircraft, property used
 * for entertainment or recreation). They sit on an asset of an activity's
 * depreciation answers (depreciation.ts) and on the activity itself. The
 * taxpayer states them; no official document holds them.
 */

/*
 * irs-4562-inst-2025::sec::lines-26-and-27::b09–b10: a passenger automobile
 * (6,000 pounds or less; a truck or van counts, with its own Table 4 before
 * 2018) has the limits of Tables 1 to 4; an SUV over 6,000 pounds has the
 * $31,300 section 179 limit (::then-the-3::b01); another vehicle has no limit.
 * Every vehicle goes in Section B. Other listed property (a computer placed in
 * service before 2018, video equipment) goes in Section A only.
 */
export type ListedPropertyType =
  "passenger_automobile" | "truck_or_van" | "heavy_suv" | "other_vehicle" | "other";

/* Form 4562 Part V Section B, lines 30–36: one vehicle's use during 2025. */
export interface VehicleUse {
  /* Line 30: business and investment miles, without commuting. */
  businessMiles: number;
  /* Line 31. */
  commutingMiles: number;
  /* Line 32: other personal miles. */
  personalMiles: number;
  /* Line 34: available for personal use during off-duty hours. */
  availableOffDuty: boolean;
  /* Line 35: used primarily by a more than 5% owner or related person. */
  usedByOwnerOrRelated: boolean;
  /* Line 36: another vehicle is available for personal use. */
  anotherVehicleAvailable: boolean;
}

/* Form 4562 line 24c: the aircraft boxes, each checked when true. */
export interface AircraftAnswers {
  own?: boolean;
  lease?: boolean;
  charter?: boolean;
}

/* Form 4562 Part V Section C, lines 37–41: an employer's answers about the vehicles it provides. */
export interface EmployerVehicleAnswers {
  /* Line 37: a written policy that prohibits all personal use, commuting included. */
  writtenPolicyNoPersonalUse: boolean;
  /* Line 38: a written policy that prohibits personal use except commuting. */
  writtenPolicyCommutingOnly: boolean;
  /* Line 39: all use of the vehicles by employees is treated as personal use. */
  allUseTreatedAsPersonal: boolean;
  /* Line 40: more than five vehicles, with the use information obtained and kept. */
  moreThanFiveVehiclesWithRecords: boolean;
  /* Line 41: qualified automobile demonstration use. */
  qualifiedDemonstrationUse: boolean;
}

const LISTED_TYPES: readonly string[] = [
  "passenger_automobile",
  "truck_or_van",
  "heavy_suv",
  "other_vehicle",
  "other",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMiles = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

export const isListedPropertyType = (value: unknown): boolean =>
  value === undefined || LISTED_TYPES.includes(value as string);

export function isVehicleUse(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (
    isMiles(value.businessMiles) &&
    isMiles(value.commutingMiles) &&
    isMiles(value.personalMiles) &&
    typeof value.availableOffDuty === "boolean" &&
    typeof value.usedByOwnerOrRelated === "boolean" &&
    typeof value.anotherVehicleAvailable === "boolean"
  );
}

export function isAircraftAnswers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (
    isOptionalBoolean(value.own) &&
    isOptionalBoolean(value.lease) &&
    isOptionalBoolean(value.charter)
  );
}

export function isEmployerVehicleAnswers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return [
    value.writtenPolicyNoPersonalUse,
    value.writtenPolicyCommutingOnly,
    value.allUseTreatedAsPersonal,
    value.moreThanFiveVehiclesWithRecords,
    value.qualifiedDemonstrationUse,
  ].every((answer) => typeof answer === "boolean");
}
