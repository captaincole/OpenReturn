import {
  nineDigitsOf,
  type EntityRentalEntityValue,
  type EntityRentalOtherInfoCode,
  type EntityRentalPropertyValue,
  type EntityRentalSource,
} from "../../facts/index.js";
import { isPropertyTypeComplete } from "./lines.js";

/*
 * Whether an answer holds what its lines need. An answer that does not waits:
 * its key goes in missingInputs, so Cade asks for it again.
 */

/* Column (c) codes; E is "Reserved for future use" (irs-8825-inst-2025::sec::allowable-codes-for-other-information::b01). */
const OTHER_INFO_CODES: ReadonlySet<EntityRentalOtherInfoCode> = new Set([
  "A",
  "B",
  "C",
  "D",
  "F",
  "G",
  "H",
  "I",
]);

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/* 2025 has 365 days: neither count, nor the two together, can pass it. */
const DAYS_IN_YEAR = 365;

const isDayCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= DAYS_IN_YEAR;

function areDaysComplete(value: EntityRentalPropertyValue): boolean {
  const { fairRentalDays, personalUseDays } = value;
  if (!isDayCount(fairRentalDays) || !isDayCount(personalUseDays)) return false;
  return fairRentalDays + personalUseDays <= DAYS_IN_YEAR;
}

/*
 * With personal use, the expenses must be stated after any section 280A limit
 * (facts/kinds/entityRental.ts): the engine never figures the entity's own
 * return, so it asks rather than deduct a dwelling unit's whole expenses.
 */
const isPersonalUseAnswered = (value: EntityRentalPropertyValue): boolean =>
  value.personalUseDays === 0 || value.expensesAfterSection280A === true;

const hasText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

/* Line 1 and line 2a need every answer; lines 2b to 17 may be absent (none). */
export function isPropertyComplete(value: EntityRentalPropertyValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  const codes = value.otherInformation ?? [];
  const optionalAmounts = [value.otherIncome, ...Object.values(value.expenses ?? {})];
  return (
    hasText(value.address) &&
    isPropertyTypeComplete(value) &&
    codes.every((entry) => OTHER_INFO_CODES.has(entry.code)) &&
    areDaysComplete(value) &&
    isPersonalUseAnswered(value) &&
    isAmount(value.grossRents) &&
    optionalAmounts.every((amount) => amount === undefined || isAmount(amount))
  );
}

function isSourceComplete(source: EntityRentalSource): boolean {
  return (
    hasText(source.name) &&
    nineDigitsOf(source.ein) !== undefined &&
    isAmount(source.netRentalIncome)
  );
}

/* The header needs the name and a nine-digit EIN; line 21 and line 22 may be absent. */
export function isEntityComplete(value: EntityRentalEntityValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  return (
    hasText(value.name) &&
    nineDigitsOf(value.ein) !== undefined &&
    (value.form4797RentalGain === undefined || isAmount(value.form4797RentalGain)) &&
    (value.passThroughSources ?? []).every(isSourceComplete)
  );
}
