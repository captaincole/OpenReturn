/*
 * FTB 3554, New Employment Credit, for an individual on Form 540. Items A to
 * C, Part I and lines 17 to 21 figure the credit of the taxpayer's own
 * business (creditLines.ts); line 22 adds the stated K-1 credits and line 23
 * last year's carryover (creditUsed.ts). Line 25a is the credit Schedule P
 * (540) Section A2 lets the return use; line 26 carries the rest. Line 27 is
 * the stated recapture, which Form 540 line 63 adds.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { numberOrBlank, roundToPlaces, wholePart } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { HeadCountLines, OwnCreditLines } from "./creditLines.js";
import { newEmploymentCreditUsed, newEmploymentLines, type Info } from "./creditUsed.js";
import type { Form3554FilingInfo } from "./filingInfo.js";
import { header } from "./header.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  carryoverToFutureYears,
  DECIMAL_PLACES,
  recaptureOf,
} from "./lines.js";
import type { Form3554 } from "./types.js";

type Form = FormAccessor<Form3554>;
type Bindings = Partial<{ [K in keyof Form3554]: BindingFn<Form3554, Form3554FilingInfo, K> }>;
type Value = number | Unsupported | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;
const read = (form: Form) => (fieldId: string) => form[fieldId];
const files = (info: Form3554FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/* One of items A to C or Part I lines of the own credit; blank with no business. */
const own =
  <T>(pick: (lines: OwnCreditLines) => T | undefined) =>
  (_: Form, info: Form3554FilingInfo): T | undefined => {
    const lines = newEmploymentLines(info)?.own;
    return lines === undefined ? undefined : pick(lines);
  };

/* One of Part II lines 17 to 21: propagates own.gap explicitly (gapsOnRead only tracks field reads). */
const ownOrGap =
  <T>(pick: (lines: OwnCreditLines) => T | undefined) =>
  (_: Form, info: Form3554FilingInfo): T | Unsupported | undefined => {
    const lines = newEmploymentLines(info)?.own;
    if (lines === undefined) return undefined;
    return lines.gap ?? pick(lines);
  };

/*
 * One of lines 1 to 7 (Section A, the base year) or 9 to 15 (Section B,
 * 2025). Lines 1 to 7 are blank for a business that first commenced in
 * California in 2025: line 8 is 0 (ca-3554-booklet-2025::sec::base-year::b03).
 */
const headCount = (section: "base" | "current", pick: (lines: HeadCountLines) => number) =>
  own((lines) => {
    const count = lines[section];
    return count === undefined ? undefined : pick(count);
  });

const fullYear = (lines: HeadCountLines) => lines.fullYear;
const hourlyCount = (lines: HeadCountLines) => lines.hourlyCount;
const hours = (lines: HeadCountLines) => lines.hours;
const hourlyFte = (lines: HeadCountLines) => lines.hourlyEquivalents;
const salariedCount = (lines: HeadCountLines) => lines.salariedCount;
const weeks = (lines: HeadCountLines) => lines.weeks;
const salariedFte = (lines: HeadCountLines) => lines.salariedEquivalents;

const partI: Bindings = {
  "0.line.1_base_full_year_employees": headCount("base", fullYear),
  "0.line.2_base_part_year_hourly_employees": headCount("base", hourlyCount),
  "0.line.3_base_hourly_hours_worked": headCount("base", hours),
  "0.line.4_base_hourly_equivalents": headCount("base", hourlyFte),
  "0.line.5_base_part_year_salaried_employees": headCount("base", salariedCount),
  "0.line.6_base_salaried_weeks_worked": headCount("base", weeks),
  "0.line.7_base_salaried_equivalents": headCount("base", salariedFte),
  "0.line.8_base_year_full_time_equivalents": own((lines) => lines.line8),
  "0.line.9_current_full_year_employees": headCount("current", fullYear),
  "0.line.10_current_part_year_hourly_employees": headCount("current", hourlyCount),
  "0.line.11_current_hourly_hours_worked": headCount("current", hours),
  "0.line.12_current_hourly_equivalents": headCount("current", hourlyFte),
  "0.line.13_current_part_year_salaried_employees": headCount("current", salariedCount),
  "0.line.14_current_salaried_weeks_worked": headCount("current", weeks),
  "0.line.15_current_salaried_equivalents": headCount("current", salariedFte),
  "0.line.16_current_year_full_time_equivalents": own((lines) => lines.line16),
};

/* Line 25a: 0 with nothing available; else Schedule P (540) Section A2 column (b). */
function line25a(form: Form, info: Form3554FilingInfo): Value {
  const lines = newEmploymentLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line24)) return lines.line24;
  if (lines.line24 <= 0) return 0;
  return newEmploymentCreditUsed(read(form), info as Info);
}

const OVER_LIMIT = unsupported(
  "Line 25c: Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election can apply; the engine does not figure them.",
);
const NOT_FORM_540 = unsupported(
  "Line 25c is figured only against Form 540 line 35; a Form 540NR, fiduciary or entity return is not in the engine for this credit.",
);

/*
 * Line 25c: the credit "disallowed due to the $5,000,000 credit limitation"
 * and elected refundable on FTB 3870; "Do not include credit limited by your
 * tax" (ca-3554-booklet-2025::sec::all-other-qualified-taxpayers::b03). With
 * Form 540 line 35 at $5,000,000 or less nothing is disallowed and the line
 * is 0; above it the engine does not figure the limit.
 */
function line25c(form: Form, info: Form3554FilingInfo): Value {
  const lines = newEmploymentLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line24)) return lines.line24;
  if (lines.line24 <= 0) return 0;
  if (files(info, "form-540nr") || !files(info, "form-540")) return NOT_FORM_540;
  const line35 = numberOrBlank(form["form-540.line.35_total_tax_after_credits"]);
  if (line35 === undefined) return undefined;
  return line35 > BUSINESS_CREDIT_LIMIT ? OVER_LIMIT : 0;
}

/* Line 26: line 24 less lines 25a, 25b and 25c. */
function line26(form: Form, info: Form3554FilingInfo): Value {
  const lines = newEmploymentLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line24)) return lines.line24;
  const claimed = line25a(form, info);
  const refundable = line25c(form, info);
  if (isGap(claimed) || claimed === undefined) return claimed;
  if (isGap(refundable) || refundable === undefined) return refundable;
  return carryoverToFutureYears(
    lines.line24,
    claimed,
    ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
    refundable,
  );
}

const partII: Bindings = {
  "0.line.17_net_increase_full_time_employees": ownOrGap((lines) => lines.line17),
  "0.line.18_total_qualified_full_time_employees": ownOrGap((lines) => lines.line18),
  "0.line.19_applicable_percentage": ownOrGap((lines) => lines.line19),
  "0.line.20_tentative_credit": ownOrGap((lines) => lines.line20),
  "0.line.21_credit_generated": ownOrGap((lines) => lines.line21),
  "0.line.22_pass_through_credit_k1": (_, info) => newEmploymentLines(info)?.line22,
  "0.line.23_credit_carryover_prior_year": (_, info) => newEmploymentLines(info)?.line23,
  "0.line.24_total_available_credit": (_, info) => newEmploymentLines(info)?.line24,
  "0.line.25a_credit_claimed": line25a,
  // "If you are not a corporation, enter -0-" (the form).
  "0.line.25b_total_credit_assigned": (_, info) =>
    newEmploymentLines(info) === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.25c_credit_elected_refundable": line25c,
  "0.line.26_credit_carryover_future_years": line26,
  // Line 27: the stated recapture (ca-3554-booklet-2025::sec::part-iii-credit-recapture::b01); blank with none.
  "0.line.27_credit_recapture": (_, info) => {
    const recapture = info.form3554?.recapture;
    return recapture === undefined || recapture <= 0 ? undefined : recaptureOf(recapture);
  },
};

const items: Bindings = {
  "0.header.a_tentative_credit_reservation": own((lines) => lines.lineA),
  "0.header.b_semiconductor_airplane_lithium_business": own((lines) => lines.lineB),
  "0.header.c_principal_business_activity_code": own((lines) => lines.lineC),
  "0.line.section_a_base_year": own((lines) => lines.baseYear),
};

/* The four-place lines print their decimals: "rounded to four decimal places" (::base-year::b02). */
export function fourPlaces(value: unknown): string {
  if (typeof value !== "number") return "";
  const rounded = roundToPlaces(value, DECIMAL_PLACES);
  const whole = wholePart(rounded);
  const decimals = roundToPlaces((rounded - whole) * 10 ** DECIMAL_PLACES, 0);
  return `${whole}.${String(decimals).padStart(DECIMAL_PLACES, "0")}`;
}

const FOUR_PLACE_LINES = [
  "0.line.4_base_hourly_equivalents",
  "0.line.7_base_salaried_equivalents",
  "0.line.8_base_year_full_time_equivalents",
  "0.line.12_current_hourly_equivalents",
  "0.line.15_current_salaried_equivalents",
  "0.line.16_current_year_full_time_equivalents",
  "0.line.17_net_increase_full_time_employees",
  "0.line.19_applicable_percentage",
] as const;

export function register(): void {
  defineForm<Form3554, Form3554FilingInfo>("form-3554", {
    bindings: withRdpPartnerGaps("form-3554", { ...header, ...items, ...partI, ...partII }),
    formatters: Object.fromEntries(FOUR_PLACE_LINES.map((id) => [id, fourPlaces])),
  });
}
