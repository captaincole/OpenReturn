import { CA_PRIOR_YEAR_AMT_KEYS, INVESTMENT_INTEREST_KEYS } from "../../../facts/index.js";
import { resolveIsoSpread } from "../../../isoSpread.js";
import {
  filesByItsLinesFallback,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { prisonLaborCreditFactKeys } from "../3507/resolveInfo.js";
import { claimsCaPriorYearAmtCredit } from "../3510/resolveInfo.js";
import {
  missingRepealedCreditFactKeys,
  repealedCreditSectionA2Fallback,
} from "../3540/resolveInfo.js";
import { agTransportSectionA2Fallback } from "../3547/resolveInfo.js";
import { disabledAccessSectionA2Fallback } from "../3548/resolveInfo.js";
import { newEmploymentSectionA2Fallback } from "../3554/resolveInfo.js";
import { lambraSectionA2Fallback } from "../3807/resolveInfo.js";
import { meaSectionA2Fallback } from "../3808/resolveInfo.js";
import { freshFruitSectionA2Fallback } from "../3814/resolveInfo.js";
import { highRoadSectionA2Fallback } from "../3820/resolveInfo.js";
import { cannabisEquitySectionA2Fallback } from "../3821/resolveInfo.js";
import { homelessHiringSectionA2Fallback } from "../3831/resolveInfo.js";
import { filmSectionA2Fallback, moreThanTwoCreditsFallback } from "./creditCount.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { amtAnswersRequired, rentersAnswerRequired, statedSchedulePInfo } from "./statedInputs.js";

/*
 * ca-540-sched-p-inst-2025::sec::b-who-must-file::b01: "Complete Schedule P
 * (540) to see if AMT applies to you. Attach it to Form 540 only if any one of
 * the following apply": AMT is owed, there are more than two credits, a credit
 * is reported in Part III Section A1, A2 or C, or one of the two Part I
 * adjustment tests holds. The tests that need the form's own lines (AMT owed,
 * the Section A1 child and dependent care credit, and the adjustment tests)
 * are the spec's filesWhenItsLines (whoFilesByLines.ts), and
 * filesByItsLinesFallback files the form on the pass that adds it. The
 * resolver files it from facts before any line is known: a credit for prior
 * year AMT (Section A2), the prison inmate labor credit (Section A1), more
 * than two credits (creditCount.ts), and each Section A2 or C credit. The
 * explicit decision wins.
 */
export function resolveSchedulePInfo(inputs: ResolverInputs): SchedulePFilingInfo {
  const iso = resolveIsoSpread(inputs);
  const caCarryover = num(inputs, INVESTMENT_INTEREST_KEYS.caDisallowedCarryover);
  const caAmtDisallowedInterestCarryover = num(
    inputs,
    INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover,
  );
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const prisonLabor = prisonLaborCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_p",
    fallbacks: [
      /*
       * FTB 3510 reads Part II line 24 and takes its credit in Part III line 10
       * (ca-3510-inst-2025::sec::specific-line-instructions::b01), and a Section
       * A2 credit attaches the schedule (::b-who-must-file::b01 above).
       */
      {
        rule: "fallback: Form 540 files with a credit for prior year AMT (FTB 3510)",
        value: files540 && claimsCaPriorYearAmtCredit(inputs),
        triggeredByFactKeys: [CA_PRIOR_YEAR_AMT_KEYS.amt, CA_PRIOR_YEAR_AMT_KEYS.creditCarryover],
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
      /*
       * "You have credits that are reported in Part III, Section A1"
       * (::b-who-must-file::b01 above): the prison inmate labor credit, code
       * 162, offsets tax in Section A1 (ca-540-sched-p-inst-2025::sec::credit-table::b02).
       */
      {
        rule: "fallback: Form 540 files with a prison inmate labor credit (FTB 3507, Section A1)",
        value: files540 && prisonLabor.length > 0,
        triggeredByFactKeys: prisonLabor,
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
      moreThanTwoCreditsFallback(inputs, files540),
      filmSectionA2Fallback(inputs, files540),
      lambraSectionA2Fallback(inputs, files540),
      disabledAccessSectionA2Fallback(inputs, files540),
      agTransportSectionA2Fallback(inputs, files540),
      newEmploymentSectionA2Fallback(inputs, files540),
      freshFruitSectionA2Fallback(inputs, files540),
      homelessHiringSectionA2Fallback(inputs, files540),
      cannabisEquitySectionA2Fallback(inputs, files540),
      highRoadSectionA2Fallback(inputs, files540),
      meaSectionA2Fallback(inputs, files540),
      repealedCreditSectionA2Fallback(inputs, files540),
      filesByItsLinesFallback(inputs, "schedule-p"),
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "schedule-p": resolution },
    /*
     * Line 7 needs last year's AMT carryover only when there was a regular one.
     * Line 10 needs what a recorded exercise waits for. An unstated spread is not
     * asked: Cade records it only for an exercise (Form 6251 does the same).
     * Lines 20 and 22 need the AMT NOL carryover and the child's answers. These
     * are listed whether or not the form files yet: a form that does not file
     * asks nothing, and the lines that decide who files wait on them
     * (filesWhenItsLines.ts asks them when only this form does). The renter's
     * record (line 15) is asked once the form files.
     */
    missingInputs: {
      "schedule-p": [
        ...((caCarryover ?? 0) > 0
          ? missingInputs({
              [INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover]: caAmtDisallowedInterestCarryover,
            })
          : []),
        ...(iso.hasExercise ? iso.missing : []),
        ...missingInputs(amtAnswersRequired(inputs)),
        ...(files ? missingInputs(rentersAnswerRequired(inputs)) : []),
        // Under the Schedule P exception (must_file_3540 = false), Schedule P carries Part I credits and asks unstated carryovers.
        ...(files && inputs.decisionByKey.get("decisions.scope.must_file_3540") === false
          ? missingRepealedCreditFactKeys(inputs)
          : []),
      ],
    },
    ...statedSchedulePInfo(inputs),
    isoExerciseSpread: iso.spread,
    isoSharesSoldInYear: iso.soldInYear,
    caAmtDisallowedInterestCarryover,
    itemizesFederally: inputs.decisionByKey.get("decisions.itemize_vs_standard") === "itemized",
  };
}
