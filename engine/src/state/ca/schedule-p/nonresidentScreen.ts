/*
 * Schedule P (540NR) files when Schedule P (540) would file on the same
 * answers (schedule-p-540nr/resolveInfo.ts reads this resolver with the
 * answers of a full-year resident). Schedule P (540) now files by its own
 * lines (whoFilesByLines.ts), which a resolver cannot see, so on that view
 * only this resolver keeps the facts screen it used before: an incentive
 * stock option exercise, itemized deductions, or a stated Part I adjustment
 * or AMTI exclusion. The Form 540NR schedule's own test of its lines is that
 * form's to write (law audit, Schedule P (540NR)).
 */

import {
  AMT_KEYS,
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_KEYS,
  isCaAmtiExclusion,
} from "../../../facts/index.js";
import { resolveIsoSpread } from "../../../isoSpread.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";

const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

/* The keys of the stated Part I answers (an amount other than 0) and the AMTI exclusion. */
function statedAdjustmentFactKeys(inputs: ResolverInputs): string[] {
  const adjustments = Object.values(CA_AMT_ADJUSTMENT_KEYS).filter(
    (key) => (num(inputs, key) ?? 0) !== 0,
  );
  const exclusion = inputs.factByKey.get(CA_AMT_KEYS.amtiExclusion);
  return isCaAmtiExclusion(exclusion) ? [...adjustments, CA_AMT_KEYS.amtiExclusion] : adjustments;
}

/* The screen, on the Form 540NR view only; on a Form 540 return it never files. */
export function nonresidentScreenFallback(inputs: ResolverInputs, files540: boolean) {
  const nonresident = inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const iso = resolveIsoSpread(inputs);
  const itemizes = inputs.decisionByKey.get("decisions.itemize_vs_standard") === "itemized";
  const stated = statedAdjustmentFactKeys(inputs);
  return {
    rule: `fallback: the Form 540NR view (${nonresident}) with an ISO exercise (${iso.hasExercise}), itemized deductions (${itemizes}) or ${stated.length} stated Part I adjustment(s)`,
    value: nonresident && files540 && (iso.hasExercise || itemizes || stated.length > 0),
    triggeredByFactKeys: [AMT_KEYS.isoExerciseSpread, ...stated],
    triggeredByDecisionKeys: [MUST_FILE_540NR_KEY, "decisions.itemize_vs_standard"],
  };
}
