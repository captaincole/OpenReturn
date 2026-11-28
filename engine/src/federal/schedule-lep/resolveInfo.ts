import {
  getLanguagePreferenceFacts,
  makeLanguagePreferenceFactKey,
  type LanguagePreferenceFact,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { ScheduleLepFilingInfo } from "./filingInfo.js";
import type { ScheduleLepRequest } from "./lines.js";

const TAXPAYER_KEY = makeLanguagePreferenceFactKey("taxpayer");

const requestOf = (fact: LanguagePreferenceFact): ScheduleLepRequest => ({
  key: fact.key,
  owner: fact.owner,
  choice: fact.value.choice,
});

/*
 * Who files: "Schedule LEP is not mandatory but can be filed with a tax return
 * by taxpayers with limited English proficiency to indicate their language of
 * preference ... or change their language of preference"
 * (irs-1040slep-form-2025::sec::who-can-file::b01). So a person's stated
 * request files it, and nothing else does. On a joint return each spouse who
 * asks files one (joint-return::b01); a spouse's request belongs on a joint
 * return only, since a spouse on another return files with that return. A
 * request with no choice from the list files the form and is listed again. The
 * decision still wins; a decision to file with no request asks the taxpayer's.
 */
export function resolveScheduleLepInfo(inputs: ResolverInputs): ScheduleLepFilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const read = getLanguagePreferenceFacts(inputs.facts);
  const requests = read.facts.filter((fact) => fact.owner === "taxpayer" || joint).map(requestOf);
  const incomplete = read.incompleteKeys.filter((key) => key === TAXPAYER_KEY || joint);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_lep",
    fallbacks: [
      {
        rule: `fallback: ${requests.length + incomplete.length} person(s) ask for a change in language preference`,
        value: requests.length > 0 || incomplete.length > 0,
        triggeredByFactKeys: [...requests.map((request) => request.key), ...incomplete],
      },
    ],
  });
  const files = mustFile.value === true;
  const noRequest = files && requests.length === 0 && incomplete.length === 0 ? [TAXPAYER_KEY] : [];
  const missing = files ? [...incomplete, ...noRequest] : [];
  return {
    mustFile: { "schedule-lep": mustFile },
    missingInputs: {
      "schedule-lep": missingInputs(Object.fromEntries(missing.map((key) => [key, undefined]))),
    },
    scheduleLepRequests: files ? requests : undefined,
  };
}
