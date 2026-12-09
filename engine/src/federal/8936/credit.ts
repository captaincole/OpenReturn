/*
 * Form 8936 from the return: Part I from Form 1040 line 11a and the 2024
 * answers, each Schedule A, and the tax limits of Parts III and IV. Every
 * function reads cross-form fields by their full id, so Schedule 2, Schedule 3
 * and Form 8396 call them with their own accessors.
 */

import { valueOrGap } from "../../defineForm.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { foreignTaxCredit, foreignTaxCreditGap } from "../1116/credit.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import {
  claimsCredit as claimsDependentCareCredit,
  hasBenefits as hasDependentCareBenefits,
} from "../2441/lines.js";
import type { Form4563FilingInfo } from "../4563/filingInfo.js";
import { files4563, form4563Line15Total } from "../4563/results.js";
import { worksheetOf as form8863WorksheetOf, nonrefundableCreditGap } from "../8863/credit.js";
import {
  line7Of as form8880Line7Of,
  line9Of as form8880Line9Of,
  worksheetOf as form8880WorksheetOf,
  creditGap as retirementCreditGap,
} from "../8880/credit.js";
import type { MagiAnswers, VehicleOutcome } from "../8936-schedule-a/lines.js";
import {
  scheduleA,
  walkScheduleA,
  type ScheduleAResult,
  type ScheduleAWalk,
} from "../8936-schedule-a/steps.js";
import { line6lGap, reportingYearTax } from "../8978/receivers.js";
import { partIBox } from "../schedule-r/boxes.js";
import type { Form8936FilingInfo } from "./filingInfo.js";
import { modifiedAgi, taxLimit, totalOf, wholeDollars, type TaxLimitLines } from "./lines.js";

export type Accessor = { readonly [fieldId: string]: unknown };
type Value = number | Unsupported | undefined;

const FORM_2555_GAP =
  "Form 2555 files, and lines 1c and 1d take its lines 45 and 50, which these lines do not read yet.";
const files = (info: Form8936FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/* Lines 1c and 1d: blank unless Form 2555 files; then a gap. */
export function excludedIncomeGap(info: Form8936FilingInfo) {
  return files(info, "form-2555") ? unsupported(FORM_2555_GAP) : undefined;
}

/* Line 2's gap, when Form 2555 files. */
function partIGap(info: Form8936FilingInfo): string | undefined {
  return files(info, "form-2555") ? FORM_2555_GAP : undefined;
}

/*
 * Lines 1a, 1b, 1e and 2: Form 1040 line 11a, the Puerto Rico answer and Form
 * 4563 line 15 (every copy; blank without the form). Undefined while line 11a
 * or Form 4563 waits.
 */
export function line2Of(form: Accessor, info: Form8936FilingInfo & Form4563FilingInfo) {
  const agi = numberOrBlank(form["form-1040.line.11a"]);
  if (agi === undefined) return undefined;
  const form4563Line15 = form4563Line15Total(info);
  if (files4563(info) && form4563Line15 === undefined) return undefined;
  const puertoRicoExcluded = wholeDollars(info.cleanVehicleAnswers?.puertoRicoExcluded2025);
  return {
    line1a: agi,
    line1b: puertoRicoExcluded,
    line1e: form4563Line15,
    line2: modifiedAgi({ agi, puertoRicoExcluded, form4563Line15 }),
  };
}

/* Lines 3a–3e and 4: the 2024 return's amounts; undefined while the 2024 AGI waits. */
export function line4Of(info: Form8936FilingInfo) {
  const answers = info.cleanVehicleAnswers;
  if (answers?.agi2024 === undefined) return undefined;
  const added = answers.additions2024 ?? {};
  const parts = {
    agi: wholeDollars(answers.agi2024) ?? 0,
    puertoRicoExcluded: wholeDollars(added.puertoRicoExcluded),
    form2555Line45: wholeDollars(added.form2555Line45),
    form2555Line50: wholeDollars(added.form2555Line50),
    form4563Line15: wholeDollars(added.form4563Line15),
  };
  return { ...parts, line4: modifiedAgi(parts) };
}

/* Part I as the Schedules A read it. Line 2 is not known while Form 2555 files. */
function magiOf(form: Accessor, info: Form8936FilingInfo): MagiAnswers {
  return {
    status2025: info.filingStatus,
    line2: partIGap(info) === undefined ? line2Of(form, info)?.line2 : undefined,
    line4: line4Of(info)?.line4,
    status2024: info.cleanVehicleAnswers?.status2024,
  };
}

const DUPLICATE_VIN_GAP = (vin: string) =>
  `VIN ${vin} appears on more than one clean vehicle fact: a vehicle cannot claim more than one clean vehicle credit (IRC § 45W(d)(3); 26 CFR § 1.30D-4(a)(3)).`;

/* Normalized non-empty VINs appearing on two or more clean vehicle facts on this return. */
function duplicateVins(info: Form8936FilingInfo): Set<string> {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const vehicle of info.cleanVehicles ?? []) {
    const vin = vehicle.value.vin.trim().toUpperCase();
    if (vin === "") continue;
    if (seen.has(vin)) duplicates.add(vin);
    else seen.add(vin);
  }
  return duplicates;
}

/* Every Schedule A (federal/8936-schedule-a/steps.ts), in the order of the facts. */
export function scheduleAsOf(form: Accessor, info: Form8936FilingInfo): ScheduleAResult[] {
  const magi = magiOf(form, info);
  const dependent = info.cleanVehicleAnswers?.claimableAsDependent;
  const duplicates = duplicateVins(info);
  return (info.cleanVehicles ?? []).map((vehicle) => {
    const vin = vehicle.value.vin.trim().toUpperCase();
    if (duplicates.has(vin)) {
      return { reach: 0, outcome: { kind: "gap", reason: DUPLICATE_VIN_GAP(vin) } };
    }
    return scheduleA(vehicle.value, magi, dependent, info.cleanVehicleSection179?.[vehicle.key]);
  });
}

/*
 * One Schedule A copy, with its answers, for the schedule's own lines. A
 * vehicle that waits on line 2 while Form 2555 files is a gap, as on lines 6–19.
 */
export function scheduleAWalkOf(
  form: Accessor,
  info: Form8936FilingInfo,
  index: number,
): ScheduleAWalk | undefined {
  const vehicle = info.cleanVehicles?.[index];
  if (vehicle === undefined) return undefined;
  const vin = vehicle.value.vin.trim().toUpperCase();
  if (duplicateVins(info).has(vin)) {
    return { reach: 0, answers: {}, outcome: { kind: "gap", reason: DUPLICATE_VIN_GAP(vin) } };
  }
  const dependent = info.cleanVehicleAnswers?.claimableAsDependent;
  const walk = walkScheduleA(
    vehicle.value,
    magiOf(form, info),
    dependent,
    info.cleanVehicleSection179?.[vehicle.key],
  );
  const partI = partIGap(info);
  const waitsOnLine2 = walk.outcome.kind === "waits" && walk.outcome.on === "line2";
  if (!waitsOnLine2 || partI === undefined) return walk;
  return { ...walk, outcome: { kind: "gap", reason: partI } };
}

/* How far Part I goes: 1 prints lines 1a–2, 2 prints lines 3a–5. */
export function partIReach(form: Accessor, info: Form8936FilingInfo): number {
  return Math.max(0, ...scheduleAsOf(form, info).map((result) => result.reach));
}

/*
 * The Schedules A, or why the totals cannot be figured: a vehicle's gap, or a
 * Part I gap that a vehicle needs. Undefined while a vehicle waits.
 */
export function outcomesOf(
  form: Accessor,
  info: Form8936FilingInfo,
): VehicleOutcome[] | Unsupported | undefined {
  if (!files(info, "form-8936")) return undefined;
  const outcomes = scheduleAsOf(form, info).map((result) => result.outcome);
  const gap = outcomes.find((outcome) => outcome.kind === "gap");
  if (gap?.kind === "gap") return unsupported(gap.reason);
  const waitsOnLine2 = outcomes.some(
    (outcome) => outcome.kind === "waits" && outcome.on === "line2",
  );
  const partI = partIGap(info);
  if (waitsOnLine2 && partI !== undefined) return unsupported(partI);
  return outcomes.some((outcome) => outcome.kind === "waits") ? undefined : outcomes;
}

/* A total over the Schedules A (lines 6, 9, 14, 19; Schedule 2 lines 1b, 1c). */
export function totalOver(
  form: Accessor,
  info: Form8936FilingInfo,
  pick: (outcome: VehicleOutcome) => number | undefined,
): Value {
  const outcomes = outcomesOf(form, info);
  if (outcomes === undefined || "unsupported" in outcomes) return outcomes;
  return totalOf(outcomes.map(pick));
}

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * Form 2441 gap on Schedule 3 line 2: only when Form 2441 is not waiting on
 * its own missingInputs (a waiting Form 2441 waits in form2441Waits instead).
 */
function form2441Gap(form: Accessor, info: Form8936FilingInfo): string | undefined {
  if (!files(info, "form-2441")) return undefined;
  if ((info.missingInputs?.["form-2441"] ?? []).length > 0) return undefined;
  return dependentCareCreditGap(form, info);
}

/* Form 5695 Part II gap on Schedule 3 line 5b, if its line 32 reports one. */
function form5695PartIIGap(form: Accessor, info: Form8936FilingInfo): string | undefined {
  if (!files(info, "form-5695")) return undefined;
  const credit = valueOrGap(form, "form-5695.3.line.32");
  return isGap(credit) ? `Schedule 3 line 5b (Form 5695): ${credit.reason}` : undefined;
}

/* Schedule R gap on Schedule 3 line 6d, if its line 22 reports one. */
function scheduleRGap(form: Accessor, info: Form8936FilingInfo): string | undefined {
  if (!files(info, "schedule-r")) return undefined;
  const credit = valueOrGap(form, "schedule-r.1.line.22_credit");
  return isGap(credit) ? `Schedule 3 line 6d (Schedule R): ${credit.reason}` : undefined;
}

/*
 * Lines 11 and 16 add Schedule 3 lines 1 (Form 1116 or election), 2 (Form
 * 2441), 3 (Form 8863), 4 (Form 8880), 5b (Form 5695 Part II), 6d (Schedule R)
 * and 6l (Form 8978); a gap in any of them is a gap here.
 */
function otherCreditsGap(form: Accessor, info: Form8936FilingInfo): string | undefined {
  const educationGap = nonrefundableCreditGap(form, info);
  const gap =
    foreignTaxCreditGap(form, info) ??
    form2441Gap(form, info) ??
    (educationGap === undefined
      ? undefined
      : `Schedule 3 line 3 (Form 8863): ${educationGap.reason}`) ??
    form5695PartIIGap(form, info) ??
    scheduleRGap(form, info) ??
    line6lGap(info);
  if (gap !== undefined) return `Lines 11 and 16 add ${gap}`;
  return retirementCreditGap(form, info)?.reason;
}

/* True when Form 2441 files and waits on missing answers or upstream lines (not a stop at 0). */
function form2441Waits(form: Accessor, info: Form8936FilingInfo, line18: number): boolean {
  if (!files(info, "form-2441")) return false;
  if (numberOrBlank(form["form-2441.0.line.11_dependent_care_credit"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.2"]) === undefined;
  }
  const priorYear = (info.dependentCarePriorYearExpensesPaid ?? 0) > 0;
  const claims = claimsDependentCareCredit(info);
  if (claims === false && !priorYear) return false;
  if (claims === undefined) return true;
  if (hasDependentCareBenefits(info)) {
    const line29 = numberOrBlank(form["form-2441.1.line.29_line_27_minus_28"]);
    if (line29 !== undefined && line29 <= 0 && !priorYear) return false;
  }
  if (line18 - sum(form["schedule-3.0.line.1"], form["schedule-3.0.line.6l"]) <= 0) return false;
  return true;
}

/* True when Form 8880 files and waits on missing answers or upstream lines (not a stop at 0). */
function form8880Waits(form: Accessor, info: Form8936FilingInfo): boolean {
  if (!files(info, "form-8880")) return false;
  if (numberOrBlank(form["form-8880.0.line.12_retirement_savings_credit"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.4"]) === undefined;
  }
  const line7 = form8880Line7Of(info);
  if (line7 === undefined) return true;
  if (line7 === 0) return false;
  const line9 = form8880Line9Of(form, info);
  if (line9 === 0) return false;
  return form8880WorksheetOf(form, info) === undefined;
}

/* True when Form 5695 Part II has a credit on line 30 whose line 32 or Schedule 3 line 5b still waits. */
function form5695PartIIWaits(form: Accessor, info: Form8936FilingInfo): boolean {
  if (!files(info, "form-5695")) return false;
  if (numberOrBlank(form["form-5695.3.line.32"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.5b"]) === undefined;
  }
  return numberOrBlank(form["form-5695.3.line.30"]) !== undefined;
}

/* True when Schedule R files and waits on missing answers or upstream lines (not a stop at 0). */
function scheduleRWaits(form: Accessor, info: Form8936FilingInfo, line18: number): boolean {
  if (!files(info, "schedule-r")) return false;
  if (numberOrBlank(form["schedule-r.1.line.22_credit"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.6d"]) === undefined;
  }
  if (partIBox(info) === null) return false;
  const line19 = numberOrBlank(form["schedule-r.1.line.19_amount_after_reductions"]);
  if (line19 !== undefined && line19 <= 0) return false;
  const line20 = numberOrBlank(form["schedule-r.1.line.20_tentative_credit"]);
  if (
    line20 !== undefined &&
    line18 -
      sum(form["schedule-3.0.line.1"], form["schedule-3.0.line.2"], form["schedule-3.0.line.6l"]) <=
      0
  ) {
    return false;
  }
  return true;
}

/*
 * True while any filed upstream credit that lines 11 and 16 sum (Schedule 3
 * lines 1, 2, 3, 4, 5b, 6d, 6l) waits on missing inputs or evaluation, so
 * sum() never reads a waiting credit as $0.
 */
function creditsWait(form: Accessor, info: Form8936FilingInfo, line18: number): boolean {
  const line1Applies =
    info.foreignTax?.taxesWaiting === true ||
    info.foreignTax?.election === true ||
    files(info, "form-1116");
  if (
    line1Applies &&
    (typeof foreignTaxCredit(form, info) !== "number" ||
      (files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.1"]) === undefined))
  ) {
    return true;
  }
  const partner = reportingYearTax(info);
  if (
    partner.kind === "waits" ||
    (partner.kind === "amount" &&
      partner.value < 0 &&
      files(info, "schedule-3") &&
      numberOrBlank(form["schedule-3.0.line.6l"]) === undefined)
  ) {
    return true;
  }
  if (form2441Waits(form, info, line18)) return true;
  if (
    files(info, "form-8863") &&
    (form8863WorksheetOf(form, info) === undefined ||
      (files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.3"]) === undefined))
  ) {
    return true;
  }
  if (form8880Waits(form, info)) return true;
  if (form5695PartIIWaits(form, info)) return true;
  return scheduleRWaits(form, info, line18);
}

/* Line 11: Schedule 3 lines 1–4, 5b, 6d, 6l and 6m (irs-8936-inst-2025::sec::line-11::b01). */
const PART_III_CREDITS = [
  "schedule-3.0.line.1",
  "schedule-3.0.line.2",
  "schedule-3.0.line.3",
  "schedule-3.0.line.4",
  "schedule-3.0.line.5b",
  "schedule-3.0.line.6d",
  "schedule-3.0.line.6l",
  "schedule-3.0.line.6m",
];
/* Line 16: the same, without 6m (irs-8936-inst-2025::sec::part-iv-credit-for-previously-owned::b01). */
const PART_IV_CREDITS = PART_III_CREDITS.filter((id) => id !== "schedule-3.0.line.6m");

/*
 * Lines 10–13 (Part III) or 15–18 (Part IV), once line 9 or 14 is a number.
 * The instructions write "6I"; the engine reads it as Schedule 3 line 6l, the
 * Form 8978 amount (QUESTIONS.md).
 */
export function taxLimitOf(
  form: Accessor,
  info: Form8936FilingInfo,
  part: "III" | "IV",
): TaxLimitLines | Unsupported | undefined {
  const credit =
    part === "III"
      ? totalOver(form, info, (outcome) => (outcome.kind === "new" ? outcome.line12 : undefined))
      : totalOver(form, info, (outcome) =>
          outcome.kind === "previously_owned" ? outcome.line17 : undefined,
        );
  if (typeof credit !== "number") return credit;
  const gap = otherCreditsGap(form, info);
  if (gap !== undefined) return unsupported(gap);
  const tax = numberOrBlank(form["form-1040.line.18"]);
  if (tax === undefined) return undefined;
  if (creditsWait(form, info, tax)) return undefined;
  const ids = part === "III" ? PART_III_CREDITS : PART_IV_CREDITS;
  return taxLimit(credit, tax, sum(...ids.map((id) => form[id])));
}

/* Schedule 3 line 6f (Part III line 13) or 6m (Part IV line 18). */
export function personalCredit(form: Accessor, info: Form8936FilingInfo, part: "III" | "IV") {
  const lines = taxLimitOf(form, info, part);
  if (lines === undefined || "unsupported" in lines) return lines;
  return lines.credit;
}

/*
 * Why Schedule 3 line 6f or 6m is an engine gap, for a credit limit worksheet
 * that adds them (Form 8396); undefined when they are figured or blank.
 */
export function cleanVehicleCreditGap(form: Accessor, info: Form8936FilingInfo) {
  for (const part of ["III", "IV"] as const) {
    const credit = personalCredit(form, info, part);
    if (typeof credit === "object") return credit.reason;
  }
  return undefined;
}
