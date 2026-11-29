import { getLifoElectionFacts } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form970FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_970";

const NO_ELECTION =
  "Form 970 files by decision, but no LIFO election fact states the election it makes.";

/*
 * Who files: a taxpayer who elects the LIFO inventory method, "with your tax
 * return for the first tax year you intend to use the LIFO method"
 * (irs-970-form-2025::sec::when-to-file::b01). Each LIFO election fact files
 * one Form 970. An election whose line 10a is No files none: "the applicant is
 * not eligible to use the LIFO inventory method and does not need to file Form
 * 970" (face-part-ii::b02). A spouse's election belongs on a joint return only.
 * An election that is missing an answer files the form and is listed again. The
 * decision still wins, both ways.
 *
 * DECISION (2026-11-28, by the author, 970-1): "If you prefer, you can file an
 * election statement that gives the same information requested on Form 970"
 * (purpose-of-form::b01), against "File Form 970 (or a similar statement)"
 * (when-to-file::b01). The engine always files Form 970: it writes no
 * statements, and the form holds every answer it asks.
 */
export function resolve970Info(inputs: ResolverInputs): Form970FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const owned = getLifoElectionFacts(inputs.facts).filter(
    (election) => election.owner === "taxpayer" || joint,
  );
  const eligible = owned.filter((election) => election.value.agreesToAdjustments !== false);
  // A decision that files the form prints every election, line 10a No included.
  const elections = inputs.decisionByKey.get(MUST_FILE_KEY) === true ? owned : eligible;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${elections.length} LIFO inventory election(s) to file`,
        value: elections.length > 0,
        triggeredByFactKeys: elections.map((election) => election.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? elections.filter((election) => election.missing.length > 0) : [];
  return {
    mustFile: { "form-970": mustFile },
    missingInputs: {
      "form-970": missingInputs(
        Object.fromEntries(waiting.map((election) => [election.key, undefined])),
      ),
    },
    form970Elections: files ? elections : undefined,
    form970Gap: files && elections.length === 0 ? NO_ELECTION : undefined,
  };
}
