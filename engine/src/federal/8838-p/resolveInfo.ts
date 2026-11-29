import {
  getSection721cContributionFacts,
  type Section721cContributionFact,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8838PCopy, Form8838PFilingInfo } from "./filingInfo.js";
import { ALLOCATION_PARTNERSHIP_YEARS, TAX_YEAR, lineOne } from "./lines.js";

const NO_CONTRIBUTION =
  "Form 8838-P files by decision, but no section 721(c) contribution fact states a contribution that files a form this year.";

/*
 * A contribution whose answers are missing may still file this year: its date
 * is unknown, or a gain deferral contribution of the last three years waits
 * for the partnership's year end. It files and waits for the answer.
 */
function mayFileWhileWaiting(fact: Section721cContributionFact): boolean {
  if (fact.missing.length === 0) return false;
  const date = fact.value.contributionDate;
  return (
    date === undefined ||
    (date.year <= TAX_YEAR && date.year >= TAX_YEAR - ALLOCATION_PARTNERSHIP_YEARS)
  );
}

/* The copy one contribution files this year; undefined when it files none. */
function copyOf(fact: Section721cContributionFact): Form8838PCopy | undefined {
  const waiting = fact.missing.length > 0;
  const line = waiting ? undefined : lineOne(fact.value, TAX_YEAR);
  if (line !== undefined) return { contribution: fact, lineOne: line };
  return mayFileWhileWaiting(fact) ? { contribution: fact } : undefined;
}

/*
 * Who files: "A U.S. transferor must file Form 8838-P in order to apply the
 * gain deferral method ... upon a contribution of section 721(c) property to a
 * section 721(c) partnership" (irs-8838p-form-2025::sec::who-must-file::b01).
 * The form goes with the return "for the tax year in which the gain deferral
 * contribution is made and annually as required under Regulations section
 * 1.721(c)-6(b)(5)", and, for a contribution that is not a gain deferral
 * contribution, "for the tax year in which the contribution is made"
 * (how-to-file::b01). Each section 721(c) contribution fact that files this
 * year (lines.ts, lineOne) is one form. The engine does not judge whether a
 * contribution is a section 721(c) contribution: the taxpayer states it. A
 * contribution that is missing an answer files the form and is listed again.
 * The decision still wins, both ways.
 */
export function resolve8838PInfo(inputs: ResolverInputs): Form8838PFilingInfo {
  const facts = getSection721cContributionFacts(inputs.facts);
  const copies = facts.flatMap((fact) => copyOf(fact) ?? []);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8838_p",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} section 721(c) contribution(s) that file Form 8838-P this year`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.contribution.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const waiting = files ? copies.filter((copy) => copy.contribution.missing.length > 0) : [];
  return {
    mustFile: { "form-8838-p": mustFile },
    missingInputs: {
      "form-8838-p": missingInputs(
        Object.fromEntries(waiting.map((copy) => [copy.contribution.key, undefined])),
      ),
    },
    form8838PCopies: files && copies.length > 0 ? copies : undefined,
    form8838PGap: files && copies.length === 0 ? NO_CONTRIBUTION : undefined,
  };
}
