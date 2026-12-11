import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  participatesInBoycott,
  type InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";
import { INTERNATIONAL_BOYCOTT_METHOD_KEY } from "../../facts/kinds/internationalBoycottMethod.js";
import {
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  readInternationalBoycottTaxEffect,
  type InternationalBoycottTaxEffectValue,
} from "../../facts/kinds/internationalBoycottTaxEffect.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import { anyControlledForeignCorporation, excludesExtraterritorialIncome } from "../5713/lines.js";
import { resolve5713Info } from "../5713/resolveInfo.js";
import { resolve8873Info } from "../8873/resolveInfo.js";
import { boycottSchedulesOf, type BoycottSchedules } from "./family.js";
import type { BoycottBenefits, Form5713ScheduleCFilingInfo } from "./filingInfo.js";
import { icDiscAnswerMissing, icDiscBoycottDividend } from "./income.js";

const MUST_FILE_KEY = "decisions.scope.must_file_5713_schedule_c";
const FORM_ID = "form-5713-schedule-c";

const MALFORMED = `The ${INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY} fact is malformed: record it again with the line 3a shares and the parts by category, each 0 or more.`;
const NO_REPORT =
  "Schedule C (Form 5713) files by decision, but Form 5713 has no report it can read: Schedule C is attached to Form 5713 (irs-5713-schc-form-2025::sec::face-page-1::b01).";
const NO_AGREEMENT =
  "Schedule C (Form 5713) files by decision, but the Form 5713 report shows no participation in a boycott (line 12: no agreement, and no controlled corporation that took part, line 7e), so no tax benefit is lost and Form 1116 takes no reduction (irs-1116-inst-2025::sec::line-12-2::b04).";

/* Line 7d (the credit is claimed), 7b, 7c and 7j of Form 5713, read the way Form 5713 reads them. */
function benefitsOf(
  inputs: ResolverInputs,
  report: InternationalBoycottReportValue,
  foreignTax: Form1116FilingInfo,
): BoycottBenefits {
  const copies = resolve8873Info(inputs).form8873Copies ?? [];
  return {
    foreignTaxCredit:
      foreignTax.foreignTax?.election === true ||
      foreignTax.mustFile?.["form-1116"]?.value === true,
    controlledForeignCorporation: anyControlledForeignCorporation(report),
    icDisc: report.ownsIcDiscStock,
    icDiscDeferralShare: report.icDiscDeferralShare,
    extraterritorial: excludesExtraterritorialIncome(copies),
  };
}

/*
 * The answers the schedule still needs: the method and what Schedules A and B
 * wait for (family.ts), the line 3a shares with a CFC and the factor method
 * (the Form 5471 work), the split of the attributable taxes by category
 * when the credit claims both (Form 1116's reduction names it), and whether
 * the IC-DISC reports the line 4 amount (income.ts). Asked here as well as on
 * Form 1116, so the election, which has no Form 1116, asks too.
 */
function unanswered(
  schedules: BoycottSchedules,
  taxEffect: InternationalBoycottTaxEffectValue,
  benefits: BoycottBenefits,
  foreignTax: Form1116FilingInfo,
  icDiscAnswer: boolean,
): string[] {
  const shares =
    schedules.method === "boycott_factor" &&
    benefits.controlledForeignCorporation === true &&
    (taxEffect.cfcTotalIncomeShare === undefined || taxEffect.cfcIncludedIncomeShare === undefined);
  const reduction = benefits.foreignTaxCredit
    ? (foreignTax.foreignTax?.boycottWaitingFor ?? [])
    : [];
  return [
    ...new Set([
      ...schedules.waitingFor,
      ...(shares || icDiscAnswer ? [INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY] : []),
      ...reduction,
    ]),
  ];
}

/*
 * Who files: "Complete Schedule C (Form 5713) if you completed either Schedule
 * A or Schedule B of Form 5713" (irs-5713-schc-form-2025::sec::who-must-file::b01),
 * which figure "the loss of tax benefits attributable to participation in or
 * cooperation with an international boycott" (purpose-of-form::b01). So the
 * schedule files when Schedule A or Schedule B files: each needs an agreement
 * on the Form 5713 report, and Schedule B files while the method is not
 * stated. The explicit decision still wins.
 */
export function resolve5713ScheduleCInfo(inputs: ResolverInputs): Form5713ScheduleCFilingInfo {
  const schedules = boycottSchedulesOf(inputs);
  const files = schedules.scheduleAFiles || schedules.scheduleBFiles;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${files ? "Schedule A or B (Form 5713) files" : "neither Schedule A nor B (Form 5713) files"}`,
        value: files,
        triggeredByFactKeys: files
          ? [
              INTERNATIONAL_BOYCOTT_REPORT_KEY,
              ...(schedules.method === undefined ? [] : [INTERNATIONAL_BOYCOTT_METHOD_KEY]),
            ]
          : [],
      },
    ],
  });
  const filed: Form5713ScheduleCFilingInfo = {
    mustFile: { [FORM_ID]: resolution },
    icDiscBoycottDividend: icDiscBoycottDividend(inputs),
  };
  if (resolution.value !== true) return filed;
  const report = resolve5713Info(inputs).form5713?.value;
  if (report === undefined) return { ...filed, form5713ScheduleCGap: NO_REPORT };
  if (!participatesInBoycott(report)) return { ...filed, form5713ScheduleCGap: NO_AGREEMENT };
  const { taxEffect, malformedKey } = readInternationalBoycottTaxEffect(inputs.facts);
  if (malformedKey !== undefined) {
    return {
      ...filed,
      missingInputs: { [FORM_ID]: [malformedKey] },
      form5713ScheduleCGap: MALFORMED,
    };
  }
  const foreignTax = resolve1116Info(inputs);
  const benefits = benefitsOf(inputs, report, foreignTax);
  const value = taxEffect?.value ?? {};
  return {
    ...filed,
    form5713ScheduleC: {
      method: schedules.method,
      factor: schedules.factor,
      totals: schedules.totals,
      taxEffect: value,
      benefits,
    },
    missingInputs: {
      [FORM_ID]: unanswered(schedules, value, benefits, foreignTax, icDiscAnswerMissing(inputs)),
    },
  };
}
