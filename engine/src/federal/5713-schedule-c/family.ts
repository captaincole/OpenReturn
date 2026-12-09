/*
 * What Schedule C (Form 5713) and Form 1116 read from the rest of the Form
 * 5713 family: the method (one fact for Schedules A, B and C), the
 * international boycott factor of Schedule A, the line o totals of Schedule B,
 * and the reduction of the foreign tax credit that follows. Pure functions of
 * the resolver inputs: they call the schedules' resolvers and exports, never
 * Schedule C's or Form 1116's, so no resolver calls itself.
 */

import { getForeignCorporationFacts } from "../../facts/kinds/foreignCorporation.js";
import {
  agreesToBoycott,
  controlledCorporationCooperated,
} from "../../facts/kinds/internationalBoycott.js";
import {
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  readInternationalBoycottMethod,
  type InternationalBoycottMethod,
} from "../../facts/kinds/internationalBoycottMethod.js";
import {
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  readInternationalBoycottTaxEffect,
} from "../../facts/kinds/internationalBoycottTaxEffect.js";
import { roundDollars, roundToPlaces, sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  internationalBoycottFactors,
  type InternationalBoycottFactorOfSchedule,
} from "../5713-schedule-a/factor.js";
import { BOYCOTT_FACTOR_PLACES } from "../5713-schedule-a/lines.js";
import { resolve5713ScheduleAInfo } from "../5713-schedule-a/resolveInfo.js";
import { resolve5713ScheduleBInfo } from "../5713-schedule-b/resolveInfo.js";
import {
  specificallyAttributableTotals,
  type ScheduleBColumnTotals,
} from "../5713-schedule-b/totals.js";
import { anyControlledForeignCorporation } from "../5713/lines.js";
import { resolve5713Info } from "../5713/resolveInfo.js";
import { icDiscLines, subpartFLines } from "./lines.js";

const SCHEDULE_A = "form-5713-schedule-a";
const SCHEDULE_B = "form-5713-schedule-b";

/* The results of Schedules A and B: a string is the reason a result is a gap; undefined while it waits or does not file. */
export interface BoycottSchedules {
  method?: InternationalBoycottMethod;
  scheduleAFiles: boolean;
  scheduleBFiles: boolean;
  /* Schedule A line 3, every copy added (combinedFactor). */
  factor: number | string | undefined;
  /* Schedule B line o, every copy added (federal/5713-schedule-b/totals.ts). */
  totals: ScheduleBColumnTotals | string | undefined;
  /* The answers the schedules wait for: the method, and their own missing inputs. */
  waitingFor: string[];
}

const isUnsupported = (value: object): value is Unsupported => "unsupported" in value;

/*
 * DECISION (2026-11-29, by the author, 5713-schedule-c-2): with more than one
 * boycott, Schedule C lines 2a(2), 3a(4), 4a(2) and 6b print the factors of
 * every Schedule A added. Schedule A says "Compute a separate boycott factor
 * and a separate schedule for each international boycott"
 * (irs-5713-scha-form-2025::sec::specific-instructions::b01); Schedule C has
 * one line for "International boycott factor from Schedule A (Form 5713), line
 * 3" and one multiplication (irs-5713-schc-form-2025::sec::face-page-1::b01),
 * and no rule for two. The engine adds them: each boycott costs its own share
 * of the benefit, the schedules share one denominator (line 2) and no
 * operation is on two of them, so the sum is one factor over every boycott
 * operation, and Schedule C adds every Schedule B's line o the same way.
 */
function combinedFactor(
  factors: InternationalBoycottFactorOfSchedule[] | Unsupported | undefined,
): number | string | undefined {
  if (factors === undefined) return undefined;
  if (isUnsupported(factors)) return factors.reason;
  const each: number[] = [];
  for (const { factor } of factors) {
    if (typeof factor !== "number") return factor.reason;
    each.push(factor);
  }
  return roundToPlaces(sum(...each), BOYCOTT_FACTOR_PLACES);
}

const totalsOf = (
  totals: ScheduleBColumnTotals | Unsupported | undefined,
): ScheduleBColumnTotals | string | undefined =>
  totals !== undefined && isUnsupported(totals) ? totals.reason : totals;

/* The family as Schedule C reads it, from the facts. */
export function boycottSchedulesOf(inputs: ResolverInputs): BoycottSchedules {
  const method = readInternationalBoycottMethod(inputs.facts);
  const scheduleA = resolve5713ScheduleAInfo(inputs);
  const report = resolve5713Info(inputs);
  const scheduleB = resolve5713ScheduleBInfo(inputs);
  const withReport = {
    ...report,
    ...scheduleB,
    mustFile: { ...report.mustFile, ...scheduleB.mustFile },
  };
  const factor = combinedFactor(internationalBoycottFactors(scheduleA));
  const totals = totalsOf(specificallyAttributableTotals(withReport));
  const scheduleAFiles = scheduleA.mustFile?.[SCHEDULE_A]?.value === true;
  const scheduleBFiles = scheduleB.mustFile?.[SCHEDULE_B]?.value === true;
  const waitingFor = [
    ...(method === undefined ? [INTERNATIONAL_BOYCOTT_METHOD_KEY] : []),
    ...(scheduleAFiles && factor === undefined
      ? (scheduleA.missingInputs?.[SCHEDULE_A] ?? [])
      : []),
    ...(scheduleBFiles && totals === undefined
      ? (scheduleB.missingInputs?.[SCHEDULE_B] ?? [])
      : []),
  ];
  return {
    method,
    scheduleAFiles,
    scheduleBFiles,
    factor,
    totals,
    waitingFor: [...new Set(waitingFor)],
  };
}

/*
 * The reduction of the foreign tax credit (section 908(a)): the factor on
 * Form 1116 line 34, or the attributable taxes of each category on line 12.
 */
export type BoycottCreditReduction =
  | { method: "boycott_factor"; factor: number }
  | { method: "specific_attribution"; taxes: { passive: number; general: number } };

/* The reduction, the reason it is a gap, or the answers it waits for. */
export type BoycottReductionOutcome =
  { reduction: BoycottCreditReduction } | { gap: string } | { waitingFor: string[] };

export type CreditCategory = "passive" | "general";

const NO_SCHEDULE = (schedule: string) =>
  `The ${INTERNATIONAL_BOYCOTT_METHOD_KEY} fact chooses ${schedule}, but it does not file by decision, so nothing figures the reduction of the foreign tax credit (irs-1116-inst-2025::sec::line-12-2::b04, b05).`;
const MALFORMED_SPLIT = `The ${INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY} fact is malformed: record it again with amounts of 0 or more.`;
const SPLIT_MISMATCH = (total: number) =>
  `The ${INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY} fact splits the foreign taxes attributable to the boycott by category, but its parts do not add to Schedule B (Form 5713) line o, column (4), $${total} ("Enter the appropriate part of this amount on Form 1116", irs-5713-schc-form-2025::sec::face-page-1::b02). Record the parts again.`;

/*
 * Line 2b's amount, split by category: "Enter the appropriate part of this
 * amount on Form 1116" (irs-5713-schc-form-2025::sec::face-page-1::b02).
 * When the credit has taxes in one category only (the election is passive),
 * that category takes it all; with both, the tax-effect fact states the
 * parts, and they must add to the total.
 */
function taxesByCategory(
  total: number,
  claimed: readonly CreditCategory[],
  inputs: ResolverInputs,
): BoycottReductionOutcome {
  const attributed = (passive: number, general: number): BoycottReductionOutcome => ({
    reduction: { method: "specific_attribution", taxes: { passive, general } },
  });
  if (total <= 0) return attributed(0, 0);
  if (!(claimed.includes("passive") && claimed.includes("general"))) {
    return claimed.includes("general") ? attributed(0, total) : attributed(total, 0);
  }
  const { taxEffect, malformedKey } = readInternationalBoycottTaxEffect(inputs.facts);
  if (malformedKey !== undefined) return { gap: MALFORMED_SPLIT };
  const parts = taxEffect?.value.attributableForeignTaxes;
  if (parts === undefined) return { waitingFor: [INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY] };
  const passive = parts.passive ?? 0;
  const general = parts.general ?? 0;
  if (roundDollars(sum(passive, general)) !== total) return { gap: SPLIT_MISMATCH(total) };
  return attributed(passive, general);
}

/*
 * The reduction for the categories the credit claims, from the family:
 * "you must reduce either the total taxes available for credit or the credit
 * otherwise allowable" (irs-1116-inst-2025::sec::line-12-2::b04, b05). While
 * the method or a schedule waits, the reduction waits; a schedule's gap is
 * its gap.
 */
export function boycottCreditReductionOf(
  inputs: ResolverInputs,
  claimed: readonly CreditCategory[],
): BoycottReductionOutcome {
  const schedules = boycottSchedulesOf(inputs);
  const { method, factor, totals } = schedules;
  if (method === undefined) return { waitingFor: schedules.waitingFor };
  if (method === "boycott_factor") {
    if (typeof factor === "string") return { gap: factor };
    if (factor !== undefined) return { reduction: { method, factor } };
    if (!schedules.scheduleAFiles) return { gap: NO_SCHEDULE("Schedule A (Form 5713)") };
    return { waitingFor: schedules.waitingFor };
  }
  if (typeof totals === "string") return { gap: totals };
  if (totals !== undefined) return taxesByCategory(totals.foreignTaxes ?? 0, claimed, inputs);
  if (!schedules.scheduleBFiles) return { gap: NO_SCHEDULE("Schedule B (Form 5713)") };
  return { waitingFor: schedules.waitingFor };
}

const BOYCOTT_SUBPART_F_GAP =
  "Schedule C (Form 5713) reports or waits for CFC international boycott subpart F income (line 3a(5) or 3b, IRC section 952(a)(3)), which is an aggregate across CFCs without per-CFC attribution and may overlap stated Form 5471 Schedule I line 1h; the engine does not allocate or combine it automatically.";
const CONTROLLED_CORP_SUBPART_F_GAP =
  "Form 5713 line 7e reports that a section 304(c)-controlled corporation participated in or cooperated with an international boycott, presumed to be participation or cooperation by the controlling person under IRC § 999(e)(1) and potentially creating subpart F international boycott income under IRC § 952(a)(3); the engine has no fact for rebuttal or that corporation's boycott operations.";
const CFC_5471_CATEGORIES = new Set(["4", "5a", "5b", "5c"]);

/*
 * Form 5471 Schedule I line 1h / Schedule 1 line 8n guard (5471-F27): returns
 * unsupported() whenever Schedule C (Form 5713) files with CFC international
 * boycott subpart F income (line 3a(5) or 3b > 0, waiting, or gapped), or when
 * Form 5713 line 7e triggers the IRC § 999(e)(1) presumption alongside a CFC.
 * Pure over ResolverInputs using only the Form 5713 family (never Form 1116 or
 * Schedule C's own resolver) so there is no import cycle with Form 5471.
 */
export function cfcBoycottSubpartFGuard(inputs: ResolverInputs): Unsupported | undefined {
  const report = resolve5713Info(inputs).form5713?.value;
  if (report !== undefined && !agreesToBoycott(report) && controlledCorporationCooperated(report)) {
    const hasCfc =
      anyControlledForeignCorporation(report) !== false ||
      report.entities.some(
        (entity) =>
          entity.kind === "foreign_corporation" && entity.controlledForeignCorporation === true,
      ) ||
      getForeignCorporationFacts(inputs.facts).some((fact) =>
        (fact.value.categories ?? []).some((category) => CFC_5471_CATEGORIES.has(category)),
      ) ||
      (report.cfcEarningsShare ?? 0) > 0;
    return hasCfc ? unsupported(CONTROLLED_CORP_SUBPART_F_GAP) : undefined;
  }
  const schedules = boycottSchedulesOf(inputs);
  const files = schedules.scheduleAFiles || schedules.scheduleBFiles;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5713_schedule_c",
    fallbacks: [{ rule: "fallback: Schedule A or B (Form 5713) files", value: files }],
  });
  if (resolution.value !== true) return undefined;
  if (report === undefined) return unsupported(BOYCOTT_SUBPART_F_GAP);
  if (!agreesToBoycott(report)) return undefined;
  const cfc = anyControlledForeignCorporation(report);
  if (cfc === false) return undefined;
  if (cfc === undefined) return unsupported(BOYCOTT_SUBPART_F_GAP);
  const { taxEffect, malformedKey } = readInternationalBoycottTaxEffect(inputs.facts);
  if (malformedKey !== undefined) return unsupported(BOYCOTT_SUBPART_F_GAP);
  if (schedules.method === undefined) return unsupported(BOYCOTT_SUBPART_F_GAP);
  if (schedules.method === "boycott_factor") {
    if (typeof schedules.factor !== "number") return unsupported(BOYCOTT_SUBPART_F_GAP);
    const total = taxEffect?.value.cfcTotalIncomeShare;
    const included = taxEffect?.value.cfcIncludedIncomeShare;
    if (total === undefined || included === undefined) return unsupported(BOYCOTT_SUBPART_F_GAP);
    return subpartFLines(total, included, schedules.factor).line3a5 > 0
      ? unsupported(BOYCOTT_SUBPART_F_GAP)
      : undefined;
  }
  if (schedules.totals === undefined || typeof schedules.totals === "string") {
    return unsupported(BOYCOTT_SUBPART_F_GAP);
  }
  return roundDollars(schedules.totals.subpartFIncome ?? 0) > 0
    ? unsupported(BOYCOTT_SUBPART_F_GAP)
    : undefined;
}

const BOYCOTT_IC_DISC_DIVIDEND_GAP =
  "Schedule C (Form 5713) reports or waits for IC-DISC international boycott deemed dividend income (line 4a(3) or 4b, IRC section 995(b)(1)(F)(ii); irs-5713-schc-form-2025::sec::other-requirements::b01), which may overlap a Form 1099-DIV or be capped by current-year earnings and profits under section 995(b)(1); the engine does not add it to Form 1040 line 3b automatically.";
const CONTROLLED_CORP_IC_DISC_GAP =
  "Form 5713 line 7e reports that a section 304(c)-controlled corporation participated in or cooperated with an international boycott, presumed to be participation or cooperation by the controlling person under IRC § 999(e)(1) and potentially creating IC-DISC boycott deemed dividend income under IRC § 995(b)(1)(F)(ii); the engine has no fact for rebuttal or that corporation's boycott operations.";

/*
 * Form 1040 line 3b guard (5713-schedule-c-F4): returns unsupported() whenever
 * Schedule C (Form 5713) files with IC-DISC boycott deemed dividend income
 * (line 4a(3) or 4b > 0, waiting, or gapped), or when Form 5713 line 7e
 * triggers the IRC § 999(e)(1) presumption alongside IC-DISC stock ownership.
 */
export function icDiscBoycottDividendGuard(inputs: ResolverInputs): Unsupported | undefined {
  const report = resolve5713Info(inputs).form5713?.value;
  if (report !== undefined && !agreesToBoycott(report) && controlledCorporationCooperated(report)) {
    return report.ownsIcDiscStock === false ? undefined : unsupported(CONTROLLED_CORP_IC_DISC_GAP);
  }
  const schedules = boycottSchedulesOf(inputs);
  const files = schedules.scheduleAFiles || schedules.scheduleBFiles;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5713_schedule_c",
    fallbacks: [{ rule: "fallback: Schedule A or B (Form 5713) files", value: files }],
  });
  if (resolution.value !== true) return undefined;
  if (report === undefined) return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
  if (!agreesToBoycott(report)) return undefined;
  if (report.ownsIcDiscStock === false) return undefined;
  if (report.ownsIcDiscStock === undefined) return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
  const { malformedKey } = readInternationalBoycottTaxEffect(inputs.facts);
  if (malformedKey !== undefined) return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
  if (schedules.method === undefined) return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
  if (schedules.method === "boycott_factor") {
    if (typeof schedules.factor !== "number") return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
    if (report.icDiscDeferralShare === undefined) return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
    return icDiscLines(report.icDiscDeferralShare, schedules.factor).line4a3 > 0
      ? unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP)
      : undefined;
  }
  if (schedules.totals === undefined || typeof schedules.totals === "string") {
    return unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP);
  }
  return roundDollars(schedules.totals.icDiscIncome ?? 0) > 0
    ? unsupported(BOYCOTT_IC_DISC_DIVIDEND_GAP)
    : undefined;
}

const BOYCOTT_FORM_1118_FACTOR_GAP =
  "Schedule C (Form 5713) files with an international boycott factor (or undetermined method/factor) that reduces Form 1118, Schedule B, Part III, line 9 (IRC section 908(a); irs-1118-inst-2025::sec::line-9-2::b01); the engine does not compute Form 1118 Part III line 9 from Schedule C (Form 5713).";
const BOYCOTT_FORM_1118_SPECIFIC_GAP =
  "Schedule C (Form 5713) files with specifically attributable international boycott foreign taxes (line 2b, IRC section 908(a); irs-1118-inst-2025::sec::schedule-g::b01) or an undetermined method/total; the engine does not allocate Schedule C (Form 5713) line 2b across Form 1118 categories on Schedule G, line C.";

export interface Form1118BoycottGuards {
  /* Schedule G, line C (specific attribution: Schedule C (Form 5713), line 2b). */
  scheduleGLineC?: Unsupported;
  /* Schedule B, Part III, lines 9–10 (boycott factor: Schedule C (Form 5713), line 2a(3)). */
  partIIILine9?: Unsupported;
}

const CONTROLLED_CORP_FORM_1118_GAP =
  "Form 5713 line 7e reports that a section 304(c)-controlled corporation participated in or cooperated with an international boycott, presumed to be participation or cooperation by the controlling person under IRC § 999(e)(1) and requiring a foreign tax credit reduction under IRC § 908(a); the engine has no fact for rebuttal or that corporation's boycott operations.";

/*
 * Form 1118 boycott guards (1118-F17 and 1118-F28): returns unsupported()
 * guards for Part III lines 9–10 (boycott_factor) and Schedule G line C
 * (specific_attribution) whenever Schedule C (Form 5713) files with a boycott
 * agreement (or undetermined report/method/factor/totals), or when Form 5713
 * line 7e triggers the IRC § 999(e)(1) presumption. Pure over ResolverInputs
 * using only the Form 5713 family so there is no import cycle.
 */
export function form1118BoycottGuards(inputs: ResolverInputs): Form1118BoycottGuards {
  const report = resolve5713Info(inputs).form5713?.value;
  if (report !== undefined && !agreesToBoycott(report) && controlledCorporationCooperated(report)) {
    return {
      scheduleGLineC: unsupported(CONTROLLED_CORP_FORM_1118_GAP),
      partIIILine9: unsupported(CONTROLLED_CORP_FORM_1118_GAP),
    };
  }
  const schedules = boycottSchedulesOf(inputs);
  const files = schedules.scheduleAFiles || schedules.scheduleBFiles;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5713_schedule_c",
    fallbacks: [{ rule: "fallback: Schedule A or B (Form 5713) files", value: files }],
  });
  if (resolution.value !== true) return {};
  if (report !== undefined && !agreesToBoycott(report)) return {};
  if (report === undefined || schedules.method === undefined) {
    return {
      scheduleGLineC: unsupported(BOYCOTT_FORM_1118_SPECIFIC_GAP),
      partIIILine9: unsupported(BOYCOTT_FORM_1118_FACTOR_GAP),
    };
  }
  if (schedules.method === "boycott_factor") {
    if (typeof schedules.factor !== "number" || schedules.factor > 0) {
      return { partIIILine9: unsupported(BOYCOTT_FORM_1118_FACTOR_GAP) };
    }
    return {};
  }
  if (schedules.totals === undefined || typeof schedules.totals === "string") {
    return { scheduleGLineC: unsupported(BOYCOTT_FORM_1118_SPECIFIC_GAP) };
  }
  if (roundDollars(schedules.totals.foreignTaxes ?? 0) > 0) {
    return { scheduleGLineC: unsupported(BOYCOTT_FORM_1118_SPECIFIC_GAP) };
  }
  return {};
}
