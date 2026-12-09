/*
 * Schedule A (Form 8936), Clean Vehicle Credit Amount: one copy for each
 * vehicle placed in service in 2025 (federal/index.ts copies). Every line of a
 * copy comes from its vehicle's walk (steps.ts), the same walk whose outcome
 * Form 8936 totals, so a vehicle is stated once and figured once.
 */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import type { CleanVehicleFactValue } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { ISODate, SSN, isoDate } from "../../values.js";
import { scheduleAWalkOf } from "../8936/credit.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8936ScheduleAFilingInfo } from "./filingInfo.js";
import { transferred, type VehicleOutcome } from "./lines.js";
import type { ScheduleAWalk, YesNoLine } from "./steps.js";
import type { Form8936ScheduleA } from "./types.js";

type Info = Form8936ScheduleAFilingInfo;
type Form = FormAccessor<Form8936ScheduleA>;
type Part = CleanVehicleFactValue["kind"];
type Value = number | string | boolean | Unsupported | undefined;
type Binding = (form: Form, info: Info) => Value;
type OutcomeOf<K extends VehicleOutcome["kind"]> = Extract<VehicleOutcome, { kind: K }>;

const copyIndex = (info: Info) => info.form8936ScheduleACopyIndex ?? 0;
const vehicleOf = (info: Info) => info.cleanVehicles?.[copyIndex(info)]?.value;
const walkOf = (form: Form, info: Info) => scheduleAWalkOf(form, info, copyIndex(info));

/*
 * A line of the vehicle's part that the walk did not reach: the gap's reason
 * when the walk stopped on a gap inside that part, else blank (a "Stop here",
 * a skipped line, or an answer it waits for).
 */
function notReached(walk: ScheduleAWalk, vehicle: CleanVehicleFactValue, part: Part | undefined) {
  const inPart = part !== undefined && vehicle.kind === part && walk.answers["7"] !== false;
  return walk.outcome.kind === "gap" && inPart ? unsupported(walk.outcome.reason) : undefined;
}

/* A yes/no line's box: checked when the answer is the box's. */
const box =
  (line: YesNoLine, part: Part | undefined, yes: boolean): Binding =>
  (form, info) => {
    const vehicle = vehicleOf(info);
    const walk = walkOf(form, info);
    if (vehicle === undefined || walk === undefined) return undefined;
    const answer = walk.answers[line];
    return answer === undefined ? notReached(walk, vehicle, part) : answer === yes;
  };

const yesNo = (line: YesNoLine, part: Part | undefined, yesId: string, noId: string) => ({
  [yesId]: box(line, part, true),
  [noId]: box(line, part, false),
});

/* An amount of the part's outcome; blank when the schedule stops before it. */
function amount<K extends Part>(part: K, pick: (outcome: OutcomeOf<K>) => Value): Binding {
  return (form, info) => {
    const vehicle = vehicleOf(info);
    const walk = walkOf(form, info);
    if (vehicle === undefined || walk === undefined) return undefined;
    if (walk.outcome.kind === part) return pick(walk.outcome as OutcomeOf<K>);
    return notReached(walk, vehicle, part);
  };
}

const detail =
  (pick: (vehicle: CleanVehicleFactValue) => Value): Binding =>
  (_, info) => {
    const vehicle = vehicleOf(info);
    return vehicle === undefined ? undefined : pick(vehicle);
  };

/*
 * Line 4b: "check here if directed to do so by line 8a, 8d, 13a, or 13c" — the
 * walk ends in a repayment. A transferred credit whose walk stops on a gap
 * cannot say, and one that waits stays blank until the answer comes.
 */
const line4b: Binding = (form, info) => {
  const vehicle = vehicleOf(info);
  const walk = walkOf(form, info);
  if (vehicle === undefined || walk === undefined) return undefined;
  if (walk.outcome.kind === "repay") return true;
  if (!transferred(vehicle)) return false;
  if (walk.outcome.kind === "gap") return unsupported(walk.outcome.reason);
  return walk.outcome.kind === "waits" ? undefined : false;
};

/* Part I (irs-8936-scha-face-2025::sec::face-part-i; irs-8936-inst-2025::sec::specific-instructions-for-schedule-a::b01, line-3::b01, line-4::b01). */
const PART_I: Record<string, Binding> = {
  "0.line.1a_vehicle_year": detail((vehicle) => String(vehicle.modelYear)),
  "0.line.1b_vehicle_make": detail((vehicle) => vehicle.make),
  "0.line.1c_vehicle_model": detail((vehicle) => vehicle.model),
  "0.line.2_vehicle_identification_number": detail((vehicle) => vehicle.vin.trim() || undefined),
  "0.line.3_date_placed_in_service": detail((vehicle) =>
    ISODate.usSlash(isoDate(vehicle.placedInServiceDate)),
  ),
  "0.line.4a_transferred_credit_to_dealer_yes": detail((vehicle) => transferred(vehicle)),
  "0.line.4a_transferred_amount_seller_report": detail((vehicle) =>
    transferred(vehicle) ? roundDollars(vehicle.creditTransferredToDealer) : undefined,
  ),
  "0.line.4a_transferred_credit_to_dealer_no": detail((vehicle) => !transferred(vehicle)),
  "0.line.4b_directed_by_line_8_or_13": line4b,
  ...yesNo("5", undefined, "0.line.5_new_clean_vehicle_yes", "0.line.5_new_clean_vehicle_no"),
  ...yesNo(
    "6",
    undefined,
    "0.line.6_previously_owned_vehicle_yes",
    "0.line.6_previously_owned_vehicle_no",
  ),
  ...yesNo(
    "7",
    undefined,
    "0.line.7_qualified_commercial_vehicle_yes",
    "0.line.7_qualified_commercial_vehicle_no",
  ),
};

/* Parts II and III, a new clean vehicle (face-part-ii, face-part-iii; line-9::b01, line-10::b01–b02). */
const PART_II_III: Record<string, Binding> = {
  ...yesNo(
    "8a",
    "new",
    "0.line.8a_resold_within_30_days_yes",
    "0.line.8a_resold_within_30_days_no",
  ),
  ...yesNo(
    "8b",
    "new",
    "0.line.8b_individual_income_tax_return_yes",
    "0.line.8b_individual_income_tax_return_no",
  ),
  ...yesNo("8c", "new", "0.line.8c_2025_magi_over_limit_yes", "0.line.8c_2025_magi_over_limit_no"),
  ...yesNo("8d", "new", "0.line.8d_2024_magi_over_limit_yes", "0.line.8d_2024_magi_over_limit_no"),
  ...yesNo(
    "8e",
    "new",
    "1.line.8e_acquired_for_use_not_resale_yes",
    "1.line.8e_acquired_for_use_not_resale_no",
  ),
  "1.line.9_tentative_credit_amount": amount("new", (outcome) => outcome.line9),
  "1.line.10_business_investment_use_percentage": amount("new", (outcome) =>
    String(outcome.line10),
  ),
  "1.line.11_business_use_credit_amount": amount("new", (outcome) => outcome.line11),
  "1.line.12_personal_use_credit_amount": amount("new", (outcome) => outcome.line12),
};

/* Part IV, a previously owned clean vehicle (face-part-iv). Line 16, $4,000, is printed on the form. */
const PART_IV: Record<string, Binding> = {
  ...yesNo(
    "13a",
    "previously_owned",
    "1.line.13a_resold_within_30_days_yes",
    "1.line.13a_resold_within_30_days_no",
  ),
  ...yesNo(
    "13b",
    "previously_owned",
    "1.line.13b_2025_magi_over_limit_yes",
    "1.line.13b_2025_magi_over_limit_no",
  ),
  ...yesNo(
    "13c",
    "previously_owned",
    "1.line.13c_2024_magi_over_limit_yes",
    "1.line.13c_2024_magi_over_limit_no",
  ),
  ...yesNo(
    "13d",
    "previously_owned",
    "1.line.13d_prior_used_credit_3_years_yes",
    "1.line.13d_prior_used_credit_3_years_no",
  ),
  ...yesNo(
    "13e",
    "previously_owned",
    "1.line.13e_sales_price_over_25000_yes",
    "1.line.13e_sales_price_over_25000_no",
  ),
  ...yesNo(
    "13f",
    "previously_owned",
    "1.line.13f_acquired_for_use_not_resale_yes",
    "1.line.13f_acquired_for_use_not_resale_no",
  ),
  ...yesNo(
    "13g",
    "previously_owned",
    "1.line.13g_claimed_as_dependent_yes",
    "1.line.13g_claimed_as_dependent_no",
  ),
  "1.line.14_vehicle_sales_price": amount("previously_owned", (outcome) => outcome.line14),
  "1.line.15_sales_price_times_30_percent": amount("previously_owned", (outcome) => outcome.line15),
  "1.line.17_previously_owned_credit_amount": amount(
    "previously_owned",
    (outcome) => outcome.line17,
  ),
};

/*
 * Line 18a: blank. The elective payment election for this credit belongs to
 * the applicable entities the instructions list (tax-exempt organizations,
 * governments, the Tennessee Valley Authority, tribal governments, Alaska
 * Native Corporations, rural electric cooperatives;
 * irs-8936-inst-2025::sec::tax-exempt-and-governmental::b01), and the engine
 * files an individual's return.
 */
const line18a: Binding = () => undefined;

/* Part V, a qualified commercial clean vehicle (face-part-v; line-18b::b01 to line-23::b01). */
const PART_V: Record<string, Binding> = {
  "2.line.18a_commercial_registration_number": line18a,
  ...yesNo(
    "18b",
    "commercial",
    "2.line.18b_subject_to_depreciation_yes",
    "2.line.18b_subject_to_depreciation_no",
  ),
  ...yesNo(
    "18c",
    "commercial",
    "2.line.18c_acquired_for_use_yes",
    "2.line.18c_acquired_for_use_no",
  ),
  ...yesNo(
    "18d",
    "commercial",
    "2.line.18d_powered_by_gas_diesel_yes",
    "2.line.18d_powered_by_gas_diesel_no",
  ),
  "2.line.18e_gross_vehicle_weight_rating": (form, info) =>
    amount("commercial", () => vehicleOf(info)?.grossVehicleWeightRating)(form, info),
  "2.line.19_commercial_vehicle_cost_basis": amount("commercial", (outcome) => outcome.line19),
  "2.line.20_section_179_expense_deduction": amount("commercial", (outcome) => outcome.line20),
  "2.line.21_basis_less_section_179": amount("commercial", (outcome) => outcome.line21),
  "2.line.22_basis_times_credit_rate": amount("commercial", (outcome) => outcome.line22),
  "2.line.23_incremental_cost_vehicle": amount("commercial", (outcome) => outcome.line23),
  "2.line.24_smaller_line_22_23": amount("commercial", (outcome) => outcome.line24),
  "2.line.25_commercial_maximum_credit": amount("commercial", (outcome) => outcome.line25),
  "2.line.26_commercial_clean_vehicle_credit": amount("commercial", (outcome) => outcome.line26),
};

/* Every field's rule, by field id; a later copy's lines are these with its copy index (tests call them directly). */
export const FORM_8936_SCHEDULE_A_BINDINGS: Record<string, Binding> = {
  // "Name(s) shown on return" and "Identifying number", as on Form 8936.
  "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
  "0.header.identifying_number": (_, info) => info.taxpayerSSN,
  ...PART_I,
  ...PART_II_III,
  ...PART_IV,
  ...PART_V,
};

export function register(): void {
  defineForm<Form8936ScheduleA, Form8936ScheduleAFilingInfo>("form-8936-schedule-a", {
    bindings: FORM_8936_SCHEDULE_A_BINDINGS as Parameters<
      typeof defineForm<Form8936ScheduleA, Info>
    >[1]["bindings"],

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
