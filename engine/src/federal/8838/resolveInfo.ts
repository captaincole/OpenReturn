import { getGainRecognitionAgreementFacts } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form8838FilingInfo } from "./filingInfo.js";

const NO_AGREEMENT =
  "Form 8838 files by decision, but no gain recognition agreement fact states the transfer it covers.";

/*
 * Who files: "A United States transferor must file Form 8838 (or a similar
 * statement) if it enters into a gain recognition agreement pursuant to
 * section 367(a) with respect to the transferred property"; a U.S. citizen or
 * resident is one, also as a partner of a partnership that transfers
 * (irs-8838-form-2025::sec::who-must-file::b01). It goes with the return "for
 * the tax year the transfer is made" (how-to-file::b01). One form for each
 * agreement. A spouse's agreement belongs on a joint return only. An
 * agreement that is missing an answer files the form and is listed again. The
 * decision still wins, both ways.
 */
export function resolve8838Info(inputs: ResolverInputs): Form8838FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const agreements = getGainRecognitionAgreementFacts(inputs.facts).filter(
    (agreement) => agreement.owner === "taxpayer" || joint,
  );
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8838",
    fallbacks: [
      {
        rule: `fallback: ${agreements.length} gain recognition agreement(s) under section 367(a)`,
        value: agreements.length > 0,
        triggeredByFactKeys: agreements.map((agreement) => agreement.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? agreements.filter((agreement) => agreement.missing.length > 0) : [];
  return {
    mustFile: { "form-8838": mustFile },
    missingInputs: {
      "form-8838": missingInputs(
        Object.fromEntries(waiting.map((agreement) => [agreement.key, undefined])),
      ),
    },
    form8838Agreements: files ? agreements : undefined,
    form8838Gap: files && agreements.length === 0 ? NO_AGREEMENT : undefined,
  };
}
