import {
  AMT_KEYS,
  CA_PRIOR_YEAR_AMT_KEYS,
  INVESTMENT_INTEREST_KEYS,
} from "../../../facts/index.js";
import { resolveIsoSpread } from "../../../isoSpread.js";
import {
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { prisonLaborCreditFactKeys } from "../3507/resolveInfo.js";
import { claimsCaPriorYearAmtCredit } from "../3510/resolveInfo.js";
import { repealedCreditSectionA2Fallback } from "../3540/resolveInfo.js";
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
import {
  statedAdjustmentFactKeys,
  statedAnswersRequired,
  statedSchedulePInfo,
} from "./statedInputs.js";

/*
 * "Complete Schedule P (540) to see if AMT applies to you"
 * (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01): a stated Part I
 * adjustment, or the AMTI exclusion, is an entry on Part I, so the engine
 * completes the schedule and line 26 says whether AMT is owed.
 */
function statedAdjustmentFallback(inputs: ResolverInputs, files540: boolean) {
  const keys = statedAdjustmentFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} stated Part I adjustment(s)`,
    value: files540 && keys.length > 0,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
  };
}

/*
 * ca-540-sched-p-inst-2025::sec::b-who-must-file::b01: complete Schedule P (540)
 * to see if AMT applies; attach it when AMT is owed, when there are more than two
 * credits, or when there are adjustments on Part I lines 4 or 7–13 with AMTI over
 * the exemption. The engine completes the schedule when a stated preference
 * exists (the incentive stock option spread, line 10) or the return itemizes (the
 * Part I add-backs then come from Schedule CA): line 26 says whether AMT is owed.
 * It also attaches with a credit for prior year AMT or more than two credits
 * (creditCount.ts), and is completed with any stated Part I adjustment or the
 * AMTI exclusion (statedInputs.ts). A filer with none of these has no
 * adjustment the engine knows, so the schedule is not completed. The 540 instructions' Box C (CA AGI over the exemption
 * phase-out start, ca-540-inst-2025::sec::box-c::b01) is left out: with the
 * standard deduction and no adjustment, AMTI equals CA AGI and 7% of it less the
 * exemption never exceeds the regular tax, and Part III credits are not modeled.
 */
export function resolveSchedulePInfo(inputs: ResolverInputs): SchedulePFilingInfo {
  const iso = resolveIsoSpread(inputs);
  const caCarryover = num(inputs, INVESTMENT_INTEREST_KEYS.caDisallowedCarryover);
  const caAmtDisallowedInterestCarryover = num(
    inputs,
    INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover,
  );
  const itemizes = inputs.decisionByKey.get("decisions.itemize_vs_standard") === "itemized";
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const prisonLabor = prisonLaborCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_p",
    fallbacks: [
      {
        rule: `fallback: Form 540 files (${files540}) with an ISO exercise on record (${iso.hasExercise}, spread $${iso.spread ?? 0}) or itemized deductions (${itemizes})`,
        value: files540 && (iso.hasExercise || itemizes),
        triggeredByFactKeys: [AMT_KEYS.isoExerciseSpread],
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_ca_540",
          "decisions.itemize_vs_standard",
        ],
      },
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
      statedAdjustmentFallback(inputs, files540),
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
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "schedule-p": resolution },
    /*
     * Line 7 needs last year's AMT carryover only when there was a regular one.
     * Line 10 needs what a recorded exercise waits for. An unstated spread is not
     * asked: Cade records it only for an exercise (Form 6251 does the same).
     */
    missingInputs: {
      "schedule-p": [
        ...(files && (caCarryover ?? 0) > 0
          ? missingInputs({
              [INVESTMENT_INTEREST_KEYS.caAmtDisallowedCarryover]: caAmtDisallowedInterestCarryover,
            })
          : []),
        ...(iso.hasExercise ? iso.missing : []),
        ...(files ? missingInputs(statedAnswersRequired(inputs)) : []),
      ],
    },
    ...statedSchedulePInfo(inputs),
    isoExerciseSpread: iso.spread,
    isoSharesSoldInYear: iso.soldInYear,
    caAmtDisallowedInterestCarryover,
  };
}
