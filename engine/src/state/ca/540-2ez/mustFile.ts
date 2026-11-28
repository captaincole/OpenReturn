/*
 * Who files Form 540 2EZ. A full-year resident whose return fits the booklet's
 * table "may" file it in place of Form 540
 * (ca-540-2ez-booklet-2025::sec::things-you-need-to-know-before-you-complete-form-540-2ez::b01,
 * ::check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b01). It
 * is a choice, never a requirement: no fact files the form, only the decision.
 * Form 540 is the default.
 *
 * One return files one of the three California returns: Form 540NR for a
 * part-year resident or a nonresident, else Form 540 2EZ when the decision
 * chooses it, else Form 540 (state/ca/540nr/mustFile.ts reads this file's
 * decision for Form 540). A return that files Form 540 2EZ and does not
 * qualify for it shows the reason on the form's lines (qualification.ts).
 */

import type { MustFileResolution } from "../../../filingInfo.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { files540NR } from "../540nr/mustFile.js";

export const MUST_FILE_540_2EZ_KEY = "decisions.scope.must_file_540_2ez";

const derivation = (rule: string) => ({
  decidedBy: "engine" as const,
  rule,
  triggeredByFactKeys: [],
  triggeredByDecisionKeys: [MUST_FILE_540_2EZ_KEY],
});

export function form540TwoEZMustFile(inputs: ResolverInputs): MustFileResolution {
  const explicit = inputs.decisionByKey.get(MUST_FILE_540_2EZ_KEY);
  if (explicit === true && files540NR(inputs)) {
    return {
      decisionKey: MUST_FILE_540_2EZ_KEY,
      value: false,
      derivation: derivation(
        "Form 540NR files instead: a part-year resident or a nonresident cannot use Form 540 2EZ",
      ),
    };
  }
  if (typeof explicit === "boolean") {
    return {
      decisionKey: MUST_FILE_540_2EZ_KEY,
      value: explicit,
      derivation: derivation(`explicit decision: ${MUST_FILE_540_2EZ_KEY} = ${explicit}`),
    };
  }
  return {
    decisionKey: MUST_FILE_540_2EZ_KEY,
    value: false,
    derivation: derivation("no decision: Form 540 is the California resident return by default"),
  };
}

/* Form 540 2EZ files on this return. */
export const files540TwoEZ = (inputs: ResolverInputs): boolean =>
  form540TwoEZMustFile(inputs).value === true;
