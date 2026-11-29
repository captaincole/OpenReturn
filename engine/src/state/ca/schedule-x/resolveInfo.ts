import { CA_AMENDED_RETURN_KEY, type CaAmendedReturnFactValue } from "../../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { ScheduleXFilingInfo } from "./filingInfo.js";

export const MUST_FILE_SCHEDULE_X_KEY = "decisions.scope.must_file_schedule_x";

/*
 * The answers are asked again until Part II has a reason ("Check all that
 * apply") and an explanation ("Explain each change separately and in detail",
 * ca-540-sched-x-inst-2025::sec::line-2::b01).
 */
function complete(original: CaAmendedReturnFactValue | undefined) {
  if (original === undefined || original === null) return undefined;
  const explained = (original.explanation ?? "").trim() !== "";
  return (original.reasons ?? []).length > 0 && explained ? original : undefined;
}

/*
 * Who files: "If you are an individual filing an amended personal income tax
 * return, use Schedule X" (ca-540-sched-x-inst-2025::sec::purpose::b01).
 *
 * This is not amended-return support. The engine computes one return and has
 * no state in which that return is "the amended one", and no fact about the
 * original return's results beyond what the taxpayer states for this
 * schedule. Only the explicit decision says the return is amended; then the
 * schedule prints the reconciliation against the return this run computes,
 * and the taxpayer's reasons (QUESTIONS.md, "Proposals for a discussion").
 */
export function resolveScheduleXInfo(inputs: ResolverInputs): ScheduleXFilingInfo {
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_SCHEDULE_X_KEY,
    fallbacks: [
      {
        rule: "fallback: no fact says the return is amended; only the decision files Schedule X",
        value: false,
      },
    ],
  });
  const original = inputs.factByKey.get(CA_AMENDED_RETURN_KEY) as
    CaAmendedReturnFactValue | undefined;
  return {
    mustFile: { "schedule-x": resolution },
    missingInputs: {
      "schedule-x":
        resolution.value === true
          ? missingInputs({ [CA_AMENDED_RETURN_KEY]: complete(original) })
          : [],
    },
    caAmendedReturn: original,
  };
}
