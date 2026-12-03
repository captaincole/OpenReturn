import { depreciationActivities } from "../../../federal/4562/resolveInfo.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form3885AActivity, Form3885AFilingInfo } from "./filingInfo.js";
import { form3885AFigures, mustFile3885A } from "./lines.js";
import { rentalLine1 } from "./rentalPassive.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3885a";

/*
 * Every business and rental of this return with depreciation answers (Form
 * 4562's list), with line 1: a business is passive when the owner did not
 * materially participate; a rental by California's test (rentalPassive.ts).
 */
export function caDepreciationActivities(inputs: ResolverInputs): Form3885AActivity[] {
  return depreciationActivities(inputs).map((activity) => {
    if (activity.kind === "rental") {
      const line1 = rentalLine1(inputs, activity.factKey, activity.rental);
      return {
        ...activity,
        passive: line1.passive,
        passiveGap: line1.gap,
        passiveWaitingKeys: line1.waitingKeys,
      };
    }
    const participated = activity.business.materiallyParticipated;
    return { ...activity, passive: participated === undefined ? undefined : !participated };
  });
}

/*
 * ca-3885a-inst-2025::sec::a-purpose::b01: use the form only when California
 * and federal depreciation or amortization differ; one form for each activity
 * with a difference (::specific-line-instructions::b01). The return files it
 * with Form 540. An activity whose figures the engine cannot compute (lines.ts
 * gaps) files too, when it has 2025 assets: the special allowance alone makes a
 * difference, and its lines say why they are blank.
 */
export function resolve3885AInfo(inputs: ResolverInputs): Form3885AFilingInfo {
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const activities = files540
    ? caDepreciationActivities(inputs).filter(
        (activity) =>
          mustFile3885A(activity.depreciation) ||
          // A research cost asks its California period (amortization.ts); its difference is not known yet.
          form3885AFigures(activity.depreciation).amortizationWaits ||
          (form3885AFigures(activity.depreciation).gap !== undefined &&
            (activity.depreciation.assets?.length ?? 0) > 0),
      )
    : [];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: Form 540 files (${files540}) and ${activities.length} business or rental has a California depreciation or amortization difference`,
        value: activities.length > 0,
        triggeredByFactKeys: activities.map((activity) => activity.factKey),
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
    ],
  });
  /*
   * Line 1 of a self-rental waits for its California carryover (rentalPassive.ts);
   * a research cost for its California period, on the activity's fact.
   */
  const waiting = activities.flatMap((activity) => [
    ...(activity.passiveWaitingKeys ?? []),
    ...(form3885AFigures(activity.depreciation).amortizationWaits ? [activity.factKey] : []),
  ]);
  return {
    mustFile: { "form-3885a": resolution },
    missingInputs: { "form-3885a": resolution.value === true ? waiting : [] },
    form3885aActivities: activities,
  };
}
