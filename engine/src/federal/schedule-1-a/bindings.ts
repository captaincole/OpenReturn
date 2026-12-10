/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { age65Box } from "../1040/deductions.js";
import { exclusionTotal, files2555, housingDeductionTotal } from "../2555/results.js";
import { form4563Line15Total, form4563Waits } from "../4563/results.js";
import type { Schedule1AFilingInfo } from "./filingInfo.js";
import {
  anyPartWaits,
  carLoanGap,
  partIIBindings,
  partIIIBindings,
  partIVBindings,
} from "./parts.js";
import type { FormSchedule1A } from "./types.js";

// Part V (irs-1040-inst-2025::sec::part-v::b02): $6,000 per person, reduced 6% above the MAGI threshold.
const SENIOR_AMOUNT = 6000;
const SENIOR_PHASEOUT_RATE = 0.06;
const SENIOR_THRESHOLD = 75000;
const SENIOR_THRESHOLD_MFJ = 150000;

interface SeniorClaims {
  you: boolean;
  spouse: boolean;
}

/*
 * Lines 36a/36b: born before January 2, 1961 with a valid SSN; a married filer
 * must file jointly (part-v::b01). "If a taxpayer was born before January 2,
 * 1961, but died in 2025 before reaching age 65, then the taxpayer doesn't
 * qualify" (part-v::b01, ::b02): Form 1040 line 12d's age box (age65Box).
 * "A valid SSN for purposes of the enhanced deduction for seniors is one that
 * is valid for employment" (part-v::b02): an ITIN is not one, and a number
 * that starts with 9 waits for the answer that says which (FILER_ITIN_KEYS).
 * An SSN the filer's answer marks not valid for employment or issued after the
 * due date is "not_valid" and takes no deduction; with no answer an SSN counts
 * as valid (facts-2). Undefined while an answer is missing.
 */
function seniorClaims(info: Schedule1AFilingInfo): SeniorClaims | undefined {
  const status = info.filingStatus;
  if (!status) return undefined;
  if (status === "married_filing_separately") return { you: false, spouse: false };
  const joint = status === "married_filing_jointly";
  const you = age65Box(info, "taxpayer");
  const spouse = joint ? age65Box(info, "spouse") : false;
  if (you === undefined || spouse === undefined) return undefined;
  const numbers = info.seniorFilerNumbers ?? {};
  const youNumber = you ? numbers.taxpayer : "ssn";
  const spouseNumber = spouse ? numbers.spouse : "ssn";
  const waits = [youNumber, spouseNumber].some((kind) => kind === undefined || kind === "ask");
  if (waits) return undefined;
  return { you: you && youNumber === "ssn", spouse: spouse && spouseNumber === "ssn" };
}

// Part V is filled only for a qualifying person (part-v::b01).
function partVApplies(info: Schedule1AFilingInfo): boolean | undefined {
  const claims = seniorClaims(info);
  return claims && (claims.you || claims.spouse);
}

export function register(): void {
  defineForm<FormSchedule1A, Schedule1AFilingInfo>("schedule-1-a", {
    bindings: {
      // No combined-name fact; concatenate first + last, as on the other schedules.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "0.line.1_agi_form_1040": (form) => {
        const agi = form["form-1040.line.11b"];
        return typeof agi === "number" ? agi : undefined;
      },
      /*
       * Line 2a: "Enter any income from Puerto Rico that you excluded"
       * (irs-1040s1a-face-2025::sec::face-part-i::b01), the excluded income of
       * the Puerto Rico residence fact (irs-1040-inst-2025::sec::part-i::b01);
       * blank with none.
       */
      "0.line.2a_puerto_rico_excluded_income": (_, info) => {
        const excluded = info.schedule1A?.puertoRicoExcludedIncome;
        return excluded !== undefined && excluded > 0 ? roundDollars(excluded) : undefined;
      },
      /*
       * MANUAL EDIT: lines 2b and 2c, "Enter the amount from Form 2555, line 45"
       * and "line 50" (irs-1040s1a-face-2025::sec::face-part-i::b01), every
       * person's form. Blank without Form 2555: "If you ... aren't filing Form
       * 2555 or 4563, then enter the amount from ... line 11b, on Schedule 1-A,
       * line 3" (irs-1040-inst-2025::sec::part-i::b01).
       */
      "0.line.2b_form_2555_line_45": (form, info) =>
        files2555(info) ? exclusionTotal(form, info) : undefined,
      "0.line.2c_form_2555_line_50": (_, info) =>
        files2555(info) ? housingDeductionTotal(info) : undefined,
      // MANUAL EDIT: line 2d, "Enter the amount from Form 4563, line 15", every person's form; blank without it.
      "0.line.2d_form_4563_line_15": (_, info) => form4563Line15Total(info),
      // Part I: complete lines 2a–2e only with Puerto Rico, Form 2555 or Form 4563 exclusions.
      "0.line.2e_total_excluded_income": (form) => {
        const parts = [
          form["0.line.2a_puerto_rico_excluded_income"],
          form["0.line.2b_form_2555_line_45"],
          form["0.line.2c_form_2555_line_50"],
          form["0.line.2d_form_4563_line_15"],
        ];
        return parts.some((part) => typeof part === "number") ? sum(...parts) : undefined;
      },
      // Without exclusions, line 3 is Form 1040 line 11b and line 2e stays blank; it waits while Form 4563 or line 2a waits.
      "0.line.3_modified_agi": (form, info) => {
        const line1 = form["0.line.1_agi_form_1040"];
        if (typeof line1 !== "number" || form4563Waits(info)) return undefined;
        if (info.schedule1A?.puertoRicoWaits === true) return undefined;
        return sum(line1, form["0.line.2e_total_excluded_income"]);
      },
      ...partIIBindings(),
      ...partIIIBindings(),
      ...partIVBindings(),
      "1.line.31_magi_from_line_3": (form, info) => {
        const line3 = form["0.line.3_modified_agi"];
        return partVApplies(info) && typeof line3 === "number" ? line3 : undefined;
      },
      "1.line.32_senior_threshold": (_, info) => {
        if (!partVApplies(info)) return undefined;
        return info.filingStatus === "married_filing_jointly"
          ? SENIOR_THRESHOLD_MFJ
          : SENIOR_THRESHOLD;
      },
      // MANUAL EDIT: line 33 has no floor; "if zero or less" only routes to line 35.
      "1.line.33_magi_over_threshold": (form) => {
        const line31 = form["1.line.31_magi_from_line_3"];
        const line32 = form["1.line.32_senior_threshold"];
        if (typeof line31 !== "number" || typeof line32 !== "number") return undefined;
        return line31 - line32;
      },
      // MANUAL EDIT: blank when line 33 is zero or less (the form skips to line 35).
      "1.line.34_senior_phaseout": (form) => {
        const line33 = form["1.line.33_magi_over_threshold"];
        if (typeof line33 !== "number" || line33 <= 0) return undefined;
        return roundDollars(line33 * SENIOR_PHASEOUT_RATE);
      },
      "1.line.35_senior_amount_per_person": (form) => {
        const line31 = form["1.line.31_magi_from_line_3"];
        const line32 = form["1.line.32_senior_threshold"];
        if (typeof line31 !== "number" || typeof line32 !== "number") return undefined;
        if (line31 - line32 <= 0) return SENIOR_AMOUNT;
        return atLeast(0, SENIOR_AMOUNT - sum(form["1.line.34_senior_phaseout"]));
      },
      "1.line.36a_senior_deduction_you": (form, info) =>
        seniorClaims(info)?.you ? form["1.line.35_senior_amount_per_person"] : undefined,
      "1.line.36b_senior_deduction_spouse": (form, info) =>
        seniorClaims(info)?.spouse ? form["1.line.35_senior_amount_per_person"] : undefined,
      "1.line.37_enhanced_senior_deduction": (form) => {
        const lines = [
          form["1.line.36a_senior_deduction_you"],
          form["1.line.36b_senior_deduction_spouse"],
        ];
        return lines.some((line) => typeof line === "number") ? sum(...lines) : undefined;
      },
      /*
       * An unfilled part adds nothing; blank when no part is filled. A part that
       * waits for an answer leaves line 38 blank, and a Part IV gap is its gap.
       */
      "1.line.38_total_additional_deductions": (form, info) => {
        const gap = carLoanGap(info);
        if (gap) return gap;
        if (anyPartWaits(info)) return undefined;
        const parts = [
          form["0.line.13_qualified_tips_deduction"],
          form["0.line.21_qualified_overtime_deduction"],
          form["1.line.30_car_loan_interest_deduction"],
          form["1.line.37_enhanced_senior_deduction"],
        ];
        return parts.some((part) => typeof part === "number") ? sum(...parts) : undefined;
      },
    },
  });
}
