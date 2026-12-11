import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  participatesInBoycott,
  readInternationalBoycottReport,
} from "../../facts/kinds/internationalBoycott.js";
import {
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  readInternationalBoycottFactor,
} from "../../facts/kinds/internationalBoycottFactor.js";
import {
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  readInternationalBoycottMethod,
} from "../../facts/kinds/internationalBoycottMethod.js";
import type { MustFileResolution } from "../../filingInfo.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8873Info } from "../8873/resolveInfo.js";
import type { Form5713ScheduleAFilingInfo } from "./filingInfo.js";
import { scheduleACopies } from "./schedules.js";

const FORM_ID = "form-5713-schedule-a";
const MUST_FILE_KEY = "decisions.scope.must_file_5713_schedule_a";

const NO_REPORT = `Schedule A (Form 5713) files by decision, but no well-formed ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact lists the operations whose purchases, sales and payroll it reports.`;
const MALFORMED = `The ${INTERNATIONAL_BOYCOTT_FACTOR_KEY} fact is malformed: record it again with its schedules (each a boycotted country and the operations' purchases, sales and payroll) and lines 2a to 2c.`;

/*
 * A filed Form 8873 that computes positive qualifying foreign trade income or
 * waits for its direct-cost test (federal/8873/resolveInfo.ts): a $0 exclusion,
 * gapped form, or declined Form 8873 does not force Schedule A alongside Schedule B.
 */
function claimsExtraterritorialExclusion(inputs: ResolverInputs): boolean {
  const info = resolve8873Info(inputs);
  if (info.mustFile?.["form-8873"]?.value !== true) return false;
  return (info.form8873Copies ?? []).some(
    (copy) =>
      copy.gap === undefined &&
      (copy.boycottReductionNeedsFactor === true ||
        (copy.part4Gap === undefined && (copy.waits || (copy.part4?.line45 ?? 0) > 0))),
  );
}

/*
 * Who files: "Complete Schedule A (Form 5713) if: You participated in or
 * cooperated with an international boycott and You are using the
 * international boycott factor to figure the loss of tax benefits. You must
 * use the international boycott factor to figure the reduction to foreign
 * trade income qualifying for the extraterritorial income exclusion"
 * (irs-5713-scha-form-2025::sec::who-must-file::b01). Participation is an
 * agreement on Form 5713 line 12 (facts/kinds/internationalBoycott.ts
 * participatesInBoycott, which adds a controlled corporation's participation,
 * presumed the filer's own). The method is the stated choice between this schedule and
 * Schedule B; while it is not stated, the form waits for it, unless a Form
 * 8873 exclusion makes the factor required. The explicit decision still wins.
 *
 * DECISION (2026-11-29, by the author, 5713-schedule-a-1): the face says
 * "Complete only if you are not computing a loss of tax benefits using the
 * specifically attributable taxes and income method on Schedule B (Form 5713)"
 * (irs-5713-scha-form-2025::sec::face-page-1::b01); the instructions say "You
 * must use the international boycott factor to figure the reduction to foreign
 * trade income qualifying for the extraterritorial income exclusion"
 * (irs-5713-scha-form-2025::sec::who-must-file::b01; irs-5713-inst-2025::sec::schedules-a-b-and-c::b01).
 * The engine follows the instructions: with a Form 8873 exclusion the schedule
 * files whatever the method, because Schedule C line 6b has no other source
 * for its factor.
 */
function mustFileOf(inputs: ResolverInputs): MustFileResolution {
  const { report } = readInternationalBoycottReport(inputs.facts);
  const agrees = report !== undefined && participatesInBoycott(report.value);
  const method = readInternationalBoycottMethod(inputs.facts);
  const required = agrees && claimsExtraterritorialExclusion(inputs);
  const explicit = inputs.decisionByKey.get(MUST_FILE_KEY);
  if (typeof explicit !== "boolean" && agrees && !required && method === undefined) {
    return {
      decisionKey: INTERNATIONAL_BOYCOTT_METHOD_KEY,
      value: undefined,
      derivation: undefined,
    };
  }
  const files = agrees && (required || method === "boycott_factor");
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: files
          ? "fallback: a boycott agreement (Form 5713 line 12) with the boycott factor method, or a Form 8873 exclusion"
          : "fallback: no boycott agreement, or the Schedule B method",
        value: files,
        triggeredByFactKeys: files
          ? [
              INTERNATIONAL_BOYCOTT_REPORT_KEY,
              ...(required ? [] : [INTERNATIONAL_BOYCOTT_METHOD_KEY]),
            ]
          : [],
      },
    ],
  });
}

/* The schedules, or what holds them back; every answer the lines read is the factor fact. */
export function resolve5713ScheduleAInfo(inputs: ResolverInputs): Form5713ScheduleAFilingInfo {
  const mustFile = mustFileOf(inputs);
  const filed: Form5713ScheduleAFilingInfo = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return filed;
  const asks = { missingInputs: { [FORM_ID]: [INTERNATIONAL_BOYCOTT_FACTOR_KEY] } };
  const { report } = readInternationalBoycottReport(inputs.facts);
  if (report === undefined) {
    return {
      ...filed,
      missingInputs: { [FORM_ID]: [INTERNATIONAL_BOYCOTT_REPORT_KEY] },
      form5713ScheduleAGap: NO_REPORT,
    };
  }
  const { factor, malformedKey } = readInternationalBoycottFactor(inputs.facts);
  if (malformedKey !== undefined) return { ...filed, ...asks, form5713ScheduleAGap: MALFORMED };
  if (factor === undefined) return { ...filed, ...asks };
  const outcome = scheduleACopies(report.value, factor.value);
  if ("gap" in outcome) return { ...filed, ...asks, form5713ScheduleAGap: outcome.gap };
  if ("waitingFor" in outcome) return { ...filed, ...asks };
  return {
    ...filed,
    missingInputs: { [FORM_ID]: [] },
    form5713ScheduleACopies: outcome.copies,
  };
}
