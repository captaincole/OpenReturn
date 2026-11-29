import {
  agreesToBoycott,
  type InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";
import {
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  readInternationalBoycottTaxEffect,
  type InternationalBoycottTaxEffectValue,
} from "../../facts/kinds/internationalBoycottTaxEffect.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import { anyControlledForeignCorporation, excludesExtraterritorialIncome } from "../5713/lines.js";
import { resolve5713Info } from "../5713/resolveInfo.js";
import { resolve8873Info } from "../8873/resolveInfo.js";
import type { BoycottBenefits, Form5713ScheduleCFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_5713_schedule_c";
const FORM_ID = "form-5713-schedule-c";

const NO_FACT = `Schedule C (Form 5713) files by decision, but no ${INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY} fact states the method and its amounts.`;
const MALFORMED = `The ${INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY} fact is malformed: record it again with the method, a factor from 0 to 1 and amounts of 0 or more.`;
const NO_REPORT =
  "Schedule C (Form 5713) files by decision, but Form 5713 has no report it can read: Schedule C is attached to Form 5713 (irs-5713-schc-form-2025::sec::face-page-1::b01).";
const NO_AGREEMENT =
  "Schedule C (Form 5713) files by decision, but the Form 5713 report shows no boycott agreement (line 12), so no participation or cooperation costs a tax benefit and Form 1116 takes no reduction (irs-1116-inst-2025::sec::line-12-2::b04).";

/* Line 7d (the credit is claimed), 7b, 7c and 7j of Form 5713, read the way Form 5713 reads them. */
function benefitsOf(
  inputs: ResolverInputs,
  report: InternationalBoycottReportValue,
): BoycottBenefits {
  const foreignTax = resolve1116Info(inputs);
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
 * The answers the schedule still needs, so Cade asks for the fact again: the
 * method when line 2, 3 or 4 applies; the factor for the factor method and for
 * line 6, which always uses it (irs-5713-schc-form-2025::sec::other-requirements::b01);
 * the line 3a shares; and the Schedule B totals of the other method.
 */
function unanswered(value: InternationalBoycottTaxEffectValue, benefits: BoycottBenefits): boolean {
  const cfc = benefits.controlledForeignCorporation === true;
  const icDisc = benefits.icDisc === true;
  const needsMethod = benefits.foreignTaxCredit || cfc || icDisc;
  const byFactor = value.method === "boycott_factor";
  const bySchedule = value.method === "specifically_attributable";
  const needsFactor = (byFactor && needsMethod) || benefits.extraterritorial === true;
  return (
    (needsMethod && value.method === undefined) ||
    (needsFactor && value.boycottFactor === undefined) ||
    (byFactor &&
      cfc &&
      (value.cfcTotalIncomeShare === undefined || value.cfcIncludedIncomeShare === undefined)) ||
    (bySchedule && benefits.foreignTaxCredit && value.attributableForeignTaxes === undefined) ||
    (bySchedule && cfc && value.attributableSubpartFIncome === undefined) ||
    (bySchedule && icDisc && value.attributableIcDiscIncome === undefined)
  );
}

/*
 * Who files: "Complete Schedule C (Form 5713) if you completed either Schedule
 * A or Schedule B of Form 5713" (irs-5713-schc-form-2025::sec::who-must-file::b01),
 * which figure "the loss of tax benefits attributable to participation in or
 * cooperation with an international boycott" (purpose-of-form::b01). An
 * agreement on the Form 5713 report is that participation (its line 12;
 * agreesToBoycott), and the tax-effect fact holds the answers the schedule
 * prints. So the fact files the schedule beside a report with an agreement.
 * Without the fact, the reduced foreign tax credit stays a named gap that
 * names it, and a filed Form 1116 asks for it (federal/1116/resolveInfo.ts).
 * The explicit decision still wins.
 */
export function resolve5713ScheduleCInfo(inputs: ResolverInputs): Form5713ScheduleCFilingInfo {
  const { taxEffect, malformedKey } = readInternationalBoycottTaxEffect(inputs.facts);
  const report = resolve5713Info(inputs).form5713?.value;
  const participates = report !== undefined && agreesToBoycott(report);
  const present = taxEffect?.key ?? malformedKey;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${present === undefined ? "no" : "a"} boycott tax-effect fact, ${participates ? "a" : "no"} boycott agreement on Form 5713`,
        value: participates && present !== undefined,
        triggeredByFactKeys: present === undefined ? [] : [present],
      },
    ],
  });
  const filed: Form5713ScheduleCFilingInfo = { mustFile: { [FORM_ID]: resolution } };
  if (resolution.value !== true) return filed;
  const asks = { missingInputs: { [FORM_ID]: [INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY] } };
  if (report === undefined) return { ...filed, form5713ScheduleCGap: NO_REPORT };
  if (!participates) return { ...filed, form5713ScheduleCGap: NO_AGREEMENT };
  if (taxEffect === undefined) {
    return { ...filed, ...asks, form5713ScheduleCGap: malformedKey ? MALFORMED : NO_FACT };
  }
  const benefits = benefitsOf(inputs, report);
  return {
    ...filed,
    form5713ScheduleC: { key: taxEffect.key, value: taxEffect.value, benefits },
    missingInputs: { [FORM_ID]: unanswered(taxEffect.value, benefits) ? [taxEffect.key] : [] },
  };
}
