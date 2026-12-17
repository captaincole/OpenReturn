import { BUSINESS_LOSS_LIMIT_KEYS, CA_BUSINESS_LOSS_LIMIT_KEYS } from "../../../facts/index.js";
import { form461Figures } from "../../../federal/461/resolveInfo.js";
import { resolveScheduleDInfo } from "../../../federal/schedule-d/resolveInfo.js";
import { roundDollars } from "../../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { scheduleDCaMustFile } from "../schedule-d-ca/mustFile.js";
import type { Form3461FilingInfo } from "./filingInfo.js";
import { caThreshold } from "./lines.js";
import { californiaBusinessLosses } from "./mustFile.js";

const FILES_540_KEY = "decisions.scope.must_file_ca_540";
const FILES_540NR_KEY = "decisions.scope.must_file_540nr";
const SCHEDULE_D_CA_KEY = "decisions.scope.must_file_schedule_d_ca";

const FORM_540NR_GAP =
  "Form 540NR files: FTB 3461 Part I then reads Schedule CA (540NR) column E (ca-3461-inst-2025::sec::line-2::b01), which the engine does not fill.";

/*
 * Who files: the California business losses, added without any income, are
 * more than the threshold (mustFile.ts). California has no rule for one
 * line's loss, as federal Form 461 has. A carryover from last year's FTB 3461
 * files the form too: line 14b and the rules for using it are on this form
 * (::line-14b::b01). The explicit decision wins.
 */
function mustFileOf(inputs: ResolverInputs) {
  const files540 = inputs.decisionByKey.get(FILES_540_KEY) === true;
  const bound = files540 ? californiaBusinessLosses(inputs) : undefined;
  const threshold = caThreshold(filingStatusOf(inputs) === "married_filing_jointly");
  const required = bound !== undefined && bound.losses > threshold;
  const carryover = num(inputs, CA_BUSINESS_LOSS_LIMIT_KEYS.priorYearCarryover) ?? 0;
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3461",
    fallbacks: [
      {
        rule: "fallback: Form 540 files and the California business losses, added without any income, are more than the threshold",
        value: required,
        triggeredByFactKeys: required ? bound.entityKeys : [],
        triggeredByDecisionKeys: required ? [FILES_540_KEY] : [],
      },
      {
        rule: "fallback: Form 540 files with a California excess business loss carryover from 2024",
        value: files540 && carryover > 0,
        triggeredByFactKeys: [CA_BUSINESS_LOSS_LIMIT_KEYS.priorYearCarryover],
        triggeredByDecisionKeys: [FILES_540_KEY],
      },
    ],
  });
}

/*
 * The California amounts of lines 3 and 8 that the federal answers state
 * (facts/kinds/caExcessBusinessLoss.ts), with the keys to ask:
 * - line 3's business part: the federal answer when Schedule D (540) does not
 *   file, since California's capital amounts are then the federal ones
 *   (ca-540-sched-d-inst-2025::sec::purpose::b01); California's answer when it
 *   does and the federal answer names a business capital amount;
 * - line 8: California's answer when the federal answer names a line 8
 *   amount; with none, California's answer if stated, else blank.
 */
function californiaAnswers(inputs: ResolverInputs) {
  const keys = CA_BUSINESS_LOSS_LIMIT_KEYS;
  const federalCapital = roundDollars(num(inputs, BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain));
  const californiaCapital = roundDollars(num(inputs, keys.businessCapitalGain));
  const capitalDiffers = scheduleDCaMustFile(inputs).value === true && federalCapital !== undefined;
  const federalLine8 = num(inputs, BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome);
  const californiaLine8 = roundDollars(num(inputs, keys.otherBusinessIncome));
  // With no federal answer there is no line 8 amount to ask about: blank.
  const noAnswer = federalLine8 === undefined ? null : undefined;
  return {
    businessCapitalGain: capitalDiffers ? californiaCapital : (federalCapital ?? 0),
    // A stated 0 is no amount: the line is blank.
    otherBusinessIncome: californiaLine8 === 0 ? null : (californiaLine8 ?? noAnswer),
    asked: {
      ...(capitalDiffers ? { [keys.businessCapitalGain]: californiaCapital } : {}),
      ...(federalLine8 !== undefined ? { [keys.otherBusinessIncome]: californiaLine8 } : {}),
    },
  };
}

/*
 * Schedule CA line 7a columns B and C with no Schedule D (540): the return
 * either states that California's capital gains are the federal ones (the
 * Schedule D (540) decision is no: "use California Schedule D (540) ... only
 * if there is a difference", ca-540-sched-d-inst-2025::sec::purpose::b01), or
 * line 3 asks that decision while the federal return has a capital gain or
 * loss (federal Schedule D, or capital gain distributions alone). Schedule D
 * (540) files on its own only for the differences the engine knows.
 */
function capitalDifference(inputs: ResolverInputs) {
  const decided = inputs.decisionByKey.get(SCHEDULE_D_CA_KEY);
  const scheduleDCa = scheduleDCaMustFile(inputs).value === true;
  const federal = resolveScheduleDInfo(inputs);
  const federalCapital =
    federal.mustFile?.["schedule-d"]?.value === true ||
    federal.capitalGainDistributions !== undefined;
  const asked = !scheduleDCa && typeof decided !== "boolean" && federalCapital;
  return {
    noCapitalDifference: decided === false,
    capitalDifferenceAsked: asked,
    missing: asked ? [SCHEDULE_D_CA_KEY] : [],
  };
}

/*
 * Line 14b asks last year's line 16 of every filer (0 is an answer); line 17
 * asks the prior adjustments only when there is a carryover. Lines 3 and 8
 * ask California's amounts (californiaAnswers), and line 3 whether
 * California's capital gains differ (capitalDifference). The rest are the federal
 * Form 461 answers (business rentals), which sort the same amounts.
 */
export function resolve3461Info(inputs: ResolverInputs): Form3461FilingInfo {
  const mustFile = mustFileOf(inputs);
  if (mustFile.value !== true) return { mustFile: { "form-3461": mustFile } };
  const keys = CA_BUSINESS_LOSS_LIMIT_KEYS;
  const carryover = roundDollars(num(inputs, keys.priorYearCarryover));
  const priorAdjustments = roundDollars(num(inputs, keys.priorYearAdjustmentsIncluded));
  const { figures, missing } = form461Figures(inputs);
  const california = californiaAnswers(inputs);
  const capital = capitalDifference(inputs);
  const asked = missingInputs({
    [keys.priorYearCarryover]: carryover,
    ...((carryover ?? 0) > 0 ? { [keys.priorYearAdjustmentsIncluded]: priorAdjustments } : {}),
    ...california.asked,
  });
  return {
    mustFile: { "form-3461": mustFile },
    missingInputs: { "form-3461": [...new Set([...missing, ...asked, ...capital.missing])] },
    form3461: {
      threshold: caThreshold(filingStatusOf(inputs) === "married_filing_jointly"),
      federal: figures,
      businessCapitalGain: california.businessCapitalGain,
      otherBusinessIncome: california.otherBusinessIncome,
      noCapitalDifference: capital.noCapitalDifference,
      capitalDifferenceAsked: capital.capitalDifferenceAsked,
      carryover,
      priorAdjustments,
      gap: inputs.decisionByKey.get(FILES_540NR_KEY) === true ? FORM_540NR_GAP : undefined,
    },
  };
}
