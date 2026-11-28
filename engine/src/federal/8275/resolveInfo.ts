import { getDisclosureStatementFacts } from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8275FilingInfo } from "./filingInfo.js";

const NO_STATEMENT =
  "Form 8275 files by decision, but no disclosure statement fact states the items it discloses.";

/*
 * Who files: a taxpayer who discloses "items or positions, except those taken
 * contrary to a regulation, that are not otherwise adequately disclosed on a
 * tax return" (irs-8275-inst-2025::sec::general-instructions::b01). Whether to
 * disclose is the taxpayer's choice, so each disclosure statement fact files
 * one Form 8275. A statement that is missing an answer files the form and is
 * listed again. The decision still wins, both ways.
 */
export function resolve8275Info(inputs: ResolverInputs): Form8275FilingInfo {
  const statements = getDisclosureStatementFacts(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8275",
    fallbacks: [
      {
        rule: `fallback: ${statements.length} disclosure statement(s) to file`,
        value: statements.length > 0,
        triggeredByFactKeys: statements.map((statement) => statement.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? statements.filter((statement) => statement.missing.length > 0) : [];
  return {
    mustFile: { "form-8275": mustFile },
    missingInputs: {
      "form-8275": missingInputs(
        Object.fromEntries(waiting.map((statement) => [statement.key, undefined])),
      ),
    },
    form8275Statements: files ? statements : undefined,
    form8275Gap: files && statements.length === 0 ? NO_STATEMENT : undefined,
  };
}
