import { getRegulationDisclosureFacts } from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8275RFilingInfo } from "./filingInfo.js";

const NO_DISCLOSURE =
  "Form 8275-R files by decision, but no regulation disclosure fact states the items it discloses.";

/*
 * Who files: "When a return position is contrary to regulations, you must file
 * Form 8275-R" (irs-8275r-inst-2025::sec::how-to-file::b01), one form for the
 * items of each pass-through entity and of each foreign entity (the same
 * block). Each regulation disclosure fact is one form. A fact that is missing
 * an answer files the form and is listed again. The decision still wins, both
 * ways.
 */
export function resolve8275RInfo(inputs: ResolverInputs): Form8275RFilingInfo {
  const disclosures = getRegulationDisclosureFacts(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8275_r",
    fallbacks: [
      {
        rule: `fallback: ${disclosures.length} regulation disclosure statement(s) to file`,
        value: disclosures.length > 0,
        triggeredByFactKeys: disclosures.map((disclosure) => disclosure.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? disclosures.filter((disclosure) => disclosure.missing.length > 0) : [];
  return {
    mustFile: { "form-8275-r": mustFile },
    missingInputs: {
      "form-8275-r": missingInputs(
        Object.fromEntries(waiting.map((disclosure) => [disclosure.key, undefined])),
      ),
    },
    form8275RDisclosures: files ? disclosures : undefined,
    form8275RGap: files && disclosures.length === 0 ? NO_DISCLOSURE : undefined,
  };
}
