import { getExemptIndividualFacts } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form8843FilingInfo } from "./filingInfo.js";
import { claimsDays, form8843Person } from "./person.js";

const NO_CLAIM =
  "Form 8843 files by decision, but no exempt individual fact states the days the person excludes or why.";

/*
 * Who files: "If you are an alien individual (other than a foreign
 * government-related individual), you must file Form 8843 to explain the basis
 * of your claim that you can exclude days of presence in the United States for
 * purposes of the substantial presence test" (irs-8843-form-2025::sec::general-instructions::b01).
 * One fact per person states the claim. A person who may not exclude the days
 * (line 8 or line 12 Yes, and no exception) or who claims none files no form.
 * A spouse's claim belongs on a joint return only; a spouse who files
 * separately files their own. A claim still missing an answer files the form
 * and is listed again. The decision still wins, both ways.
 */
export function resolve8843Info(inputs: ResolverInputs): Form8843FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const people = getExemptIndividualFacts(inputs.facts)
    .filter((fact) => fact.owner === "taxpayer" || joint)
    .map(form8843Person);
  const claims = people.filter(claimsDays);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8843",
    fallbacks: [
      {
        rule: `fallback: ${claims.length} person(s) exclude days of presence`,
        value: claims.length > 0,
        triggeredByFactKeys: claims.map((person) => person.key),
      },
    ],
  });
  const files = mustFile.value === true;
  // The decision files the form for a person the facts do not: that person's form prints too.
  const printed = files ? (claims.length > 0 ? claims : people) : [];
  const waiting = printed.filter((person) => person.missing.length > 0);
  return {
    mustFile: { "form-8843": mustFile },
    missingInputs: {
      "form-8843": missingInputs(
        Object.fromEntries(waiting.map((person) => [person.key, undefined])),
      ),
    },
    form8843People: files ? printed : undefined,
    form8843Gap: files && printed.length === 0 ? NO_CLAIM : undefined,
  };
}
