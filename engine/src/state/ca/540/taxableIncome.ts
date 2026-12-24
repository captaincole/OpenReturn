/* Form 540 taxable income: lines 12 to 19. */

import { sumOfSentParts } from "../../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "../schedule-ca/filingInfo.js";
import { partIIUnsupported } from "../schedule-ca/increasedStandard.js";
import { partIWaits } from "../schedule-ca/partIWaits.js";
import {
  californiaStandardDeduction,
  spouseItemizesSeparately,
} from "../schedule-ca/standardDeduction.js";
import { partnerPart } from "../schedule-rdp/partnerCalifornia.js";
import { filesScheduleRdp, isRdpFiling } from "../schedule-rdp/rdpFiling.js";
import { rdpFederalAgi } from "../schedule-rdp/results.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";

/*
 * MANUAL EDIT: round the W-2 box 16 sum to the nearest dollar. On a joint
 * RDP return, plus the other partner's stated box 16 wages: "Enter the total
 * amount of your state wages ... from each of your federal Form(s) W-2"
 * (ca-540-inst-2025::sec::line-12-state-wages::b01), both partners' on one
 * joint return. Blank when neither part has an amount.
 */
export const line12StateWages: Form540Line<"line.12_state_wages"> = (_, info) => {
  const ownWages = info.w2StateWages === undefined ? "none" : roundDollars(info.w2StateWages);
  const partnerWages = partnerPart(info, (partner) => partner.stateWages);
  return sumOfSentParts(ownWages, partnerWages);
};

/*
 * The first method of ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b04
 * (combine the two federal AGIs) is not figured: an RDP filing always takes
 * Schedule RDP, whose line 27 column D is that sum when nothing is adjusted.
 */
const RDP_WITHOUT_SCHEDULE_RDP =
  "An RDP filing whose California status differs from the federal one, with Schedule RDP decided not to file: line 13 combines both partners' federal AGIs, which the engine figures only on Schedule RDP (line 27, column D).";

const NO_FEDERAL_RETURN =
  "No Form 1040 files (decisions.scope.must_file_federal is false): line 13 takes federal AGI from Form 1040 line 11b, which the engine figures only on a Form 1040 that files.";

/*
 * MANUAL EDIT: an RDP filing takes "the amount from the California RDP
 * Adjustments Worksheet, line 27, column D"
 * (ca-540-inst-2025::sec::line-13-federal-adjusted-gross-income-agi-from-federal-form-1040-or-form-1040-sr-line-11b::b02);
 * every other return its Form 1040 line 11b. A blank line 11b waits for an
 * answer (a gap there blanks this line by the engine's own rule), so this line
 * waits with it: sum() would read it as $0 of federal AGI. With no Form 1040
 * filed there is no line to take.
 */
export const line13FederalAgi: Form540Line<"line.13_federal_agi"> = (form, info) => {
  if (filesScheduleRdp(info)) return rdpFederalAgi(form, info);
  if (info.mustFile?.["form-1040"]?.value === false) return unsupported(NO_FEDERAL_RETURN);
  if (isRdpFiling(info)) return unsupported(RDP_WITHOUT_SCHEDULE_RDP);
  return numberOrBlank(form["form-1040.line.11b"]);
};

/*
 * The amount Form 540 line 14 or 16 takes from Schedule CA line 27: its own
 * column when positive, plus the other column's negative as a positive amount.
 */
function adjustmentFromLine27(ownColumn: unknown, otherColumn: unknown): number {
  const own = typeof ownColumn === "number" && ownColumn > 0 ? ownColumn : 0;
  const other = typeof otherColumn === "number" && otherColumn < 0 ? -otherColumn : 0;
  return own + other;
}

/*
 * MANUAL EDIT: line 14 takes Schedule CA line 27 column B, and line 16 column C.
 * A negative column moves to the other line as a positive amount. Both lines
 * are 0 when Schedule CA is not filed
 * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b08;
 * ca-540-inst-2025::sec::line-14-california-adjustments-subtractions-from-schedule-ca-540-part-i-line-27-column-b::b01;
 * ca-540-inst-2025::sec::line-16-california-adjustments-additions-from-schedule-ca-540-part-i-line-27-column-c::b01).
 */
/*
 * Schedule CA files and a Part I line waits for an answer: line 27 is blank
 * (schedule-ca/partIWaits.ts), and lines 14 and 16 wait with it. The filing
 * info holds every form's slots, Schedule CA's among them.
 */
const scheduleCaWaits = (info: Form540FilingInfo) =>
  info.mustFile?.["schedule-ca"]?.value === true &&
  partIWaits(info as unknown as ScheduleCaFilingInfo);

export const line14CaAdjustmentsSubtractions: Form540Line<"line.14_ca_adjustments_subtractions"> = (
  form,
  info,
) =>
  scheduleCaWaits(info)
    ? undefined
    : adjustmentFromLine27(
        form["schedule-ca.3.line.c27_subtractions"],
        form["schedule-ca.3.line.c27_additions"],
      );

/*
 * Waits while line 14 waits on Schedule CA, or while line 13 waits; a line 14
 * blank because nothing applies counts 0.
 */
export const line15CaAgiBeforeAdditions: Form540Line<"line.15_ca_agi_before_additions"> = (
  form,
  info,
) =>
  scheduleCaWaits(info) || form["line.13_federal_agi"] === undefined
    ? undefined
    : sum(
        form["line.13_federal_agi"],
        form["line.14_ca_adjustments_subtractions"] === undefined
          ? 0
          : -form["line.14_ca_adjustments_subtractions"],
      );

export const line16CaAdjustmentsAdditions: Form540Line<"line.16_ca_adjustments_additions"> = (
  form,
  info,
) =>
  scheduleCaWaits(info)
    ? undefined
    : adjustmentFromLine27(
        form["schedule-ca.3.line.c27_additions"],
        form["schedule-ca.3.line.c27_subtractions"],
      );

// Waits while line 16 waits on Schedule CA, or line 15 waits; a line 16 blank because nothing applies counts 0.
export const line17CaAgi: Form540Line<"line.17_ca_agi"> = (form, info) =>
  scheduleCaWaits(info) || form["line.15_ca_agi_before_additions"] === undefined
    ? undefined
    : sum(form["line.15_ca_agi_before_additions"], form["line.16_ca_adjustments_additions"]);

/*
 * The standard deduction: the chart's, or with line 6 checked the California
 * Standard Deduction Worksheet for Dependents
 * (ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b02).
 * Schedule CA line 30 reads the same rules (schedule-ca/standardDeduction.ts).
 */
function standardDeduction(form: Form540Form, info: Form540FilingInfo): number | undefined {
  const status = info.californiaFilingStatus;
  if (status === undefined) return undefined;
  return californiaStandardDeduction(form, status, info.form540Answers);
}

// MANUAL EDIT: a person completes Schedule CA Part II, line 30 included; so line 18 too.
const partIIOpen = (info: Form540FilingInfo) =>
  info.increasedStandardDeduction !== false && info.mustFile?.["schedule-ca"]?.value === true;

/*
 * A separate return whose spouse/RDP itemizes: "you and your spouse/RDP must
 * either both itemize your deductions (even if the itemized deductions of one
 * spouse/RDP are less than the standard deduction) or both take the standard
 * deduction" (::b01). The standard deduction is 0 then (standardDeduction.ts).
 */
const spouseItemizes = (info: Form540FilingInfo) =>
  info.californiaFilingStatus !== undefined &&
  spouseItemizesSeparately(info.californiaFilingStatus, info.form540Answers);

/*
 * Line 29, the California itemized deductions: 0 with none (no Schedule A),
 * blank while Schedule A files and line 29 waits.
 */
function itemizedOnly(form: Form540Form, info: Form540FilingInfo) {
  const line29 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_29"]);
  if (line29 !== undefined) return line29;
  if (partIIOpen(info)) return partIIUnsupported(info);
  return info.mustFile?.["schedule-a"]?.value === true ? undefined : 0;
}

/*
 * MANUAL EDIT: Schedule CA line 30 when filed: it applies line 6 and the
 * spouse who itemizes (schedule-ca/standardDeduction.ts), so the two lines
 * agree. While Schedule CA files and line 30 waits (federal Schedule A waits),
 * line 18 waits too. With no Schedule CA, the same rules on line 29 alone.
 */
export const line18Deductions: Form540Line<"line.18_deductions"> = (form, info) => {
  const fromScheduleCA = form["schedule-ca.5.page2.total_itemized_30_standard_or_itemized"];
  if (typeof fromScheduleCA === "number") return fromScheduleCA;
  if (partIIOpen(info)) return partIIUnsupported(info);
  if (info.mustFile?.["schedule-ca"]?.value === true) return undefined;
  if (spouseItemizes(info)) return itemizedOnly(form, info);
  return standardDeduction(form, info);
};

/*
 * MANUAL EDIT: lines 19 to 115 wait with the line they read; 0 would print a wrong tax.
 * Line 17 blank means it waits (a Schedule CA answer, or line 13): line 19 waits too, not $0.
 */
export const line19TaxableIncome: Form540Line<"line.19_taxable_income"> = (form) => {
  const deductions = form["line.18_deductions"];
  const caAgi = form["line.17_ca_agi"];
  if (typeof deductions !== "number" || typeof caAgi !== "number") return undefined;
  return atLeast(0, caAgi - deductions);
};
