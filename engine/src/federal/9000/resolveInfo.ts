import { ALTERNATIVE_MEDIA_KEYS } from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form9000FilingInfo } from "./filingInfo.js";
import { form9000Filers } from "./lines.js";

/*
 * Who files: "Form 9000 can be filed by taxpayers with print disabilities to
 * indicate their preferred format for IRS written communications"
 * (irs-9000-form-2025::sec::who-can-file::b01). The form files when a person on
 * the return states a format (ALTERNATIVE_MEDIA_KEYS), standard print included:
 * that box cancels an earlier election (irs-9000-form-2025::sec::line-1::b01).
 * It is attached to the return (irs-9000-form-2025::sec::how-to-file::b01).
 * The explicit decision still wins. A form the decision files with no format
 * stated waits for the taxpayer's answer.
 */
export function resolve9000Info(inputs: ResolverInputs): Form9000FilingInfo {
  const filers = form9000Filers(
    filingStatusOf(inputs),
    inputs.factByKey.get(ALTERNATIVE_MEDIA_KEYS.taxpayer),
    inputs.factByKey.get(ALTERNATIVE_MEDIA_KEYS.spouse),
  );
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_9000",
    fallbacks: [
      {
        rule: "fallback: a person on the return states an alternative media format",
        value: filers.length > 0,
        triggeredByFactKeys: filers.map((filer) => ALTERNATIVE_MEDIA_KEYS[filer.owner]),
      },
    ],
  });
  const waits = resolution.value === true && filers.length === 0;
  return {
    mustFile: { "form-9000": resolution },
    missingInputs: { "form-9000": waits ? [ALTERNATIVE_MEDIA_KEYS.taxpayer] : [] },
    form9000Filers: filers,
  };
}
