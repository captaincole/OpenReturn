import {
  SPOUSE_KEYS,
  getDependentFacts,
  getTrumpAccountElectionFacts,
  type DependentFact,
  type TrumpAccountElectionFact,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { ssnOf } from "../../values.js";
import type { Form4547FilingInfo } from "./filingInfo.js";
import {
  childIsOnForm,
  childMissingKeys,
  copiesOf,
  type Form4547Child,
  type Form4547Copy,
} from "./lines.js";
import { preparerMissingKeys, preparerOf } from "./preparer.js";

const SPOUSE_NOT_ON_RETURN =
  "The Trump account election names the spouse as the elector, but the spouse is not on this return (not a joint return).";

/* A child's column from the election fact and the dependent fact with the same slug. */
function childOf(election: TrumpAccountElectionFact, dependents: DependentFact[]): Form4547Child {
  const dependent = dependents.find((fact) => fact.dependentSlug === election.childSlug);
  const person = dependent?.dependent ?? election.value.child;
  return {
    factKey: election.key,
    dependentKey: dependent?.sourceFact.key,
    elector: election.value.elector ?? "taxpayer",
    firstName: person?.firstName,
    middleName: election.value.middleName,
    lastName: person?.lastName,
    detailsRecorded: person !== undefined,
    ssn: ssnOf(person?.ssn),
    dob: person?.dob,
    relationship: person?.relationship,
    usCitizenOrResident: person?.usCitizenOrResident,
    election: election.value,
  };
}

/* Part I's answers for one elector: the home address is the return's, the person is the elector. */
function partIInputs(inputs: ResolverInputs, copy: Form4547Copy): Record<string, unknown> {
  const spouse = copy.elector === "spouse";
  const person = spouse
    ? [SPOUSE_KEYS.firstName, SPOUSE_KEYS.lastName, SPOUSE_KEYS.ssn, SPOUSE_KEYS.dob]
    : ["identity.name.first", "identity.name.last", "identity.ssn", "identity.dob"];
  const keys = [...person, "identity.address.county", "identity.phone"];
  return Object.fromEntries(keys.map((key) => [key, text(inputs, key)]));
}

/* A spouse elector needs a joint return: the spouse is not on any other return. */
const withSpouseGap = (copy: Form4547Copy, joint: boolean): Form4547Copy =>
  copy.elector === "spouse" && !joint ? { ...copy, gap: SPOUSE_NOT_ON_RETURN } : copy;

/*
 * Who files: a parent, guardian or other authorized individual who elects to
 * open a Trump account for a child, or elects the $1,000 pilot program
 * contribution for a child, files Form 4547; it "can be filed at any time,
 * including at the same time as the income tax return is filed"
 * (irs-4547-inst-2025::sec::when-to-file::b01), and the engine files it with
 * the return when an election fact asks for it. A child for whom neither
 * election can be made leaves the form (lines.ts, childIsOnForm). The decision
 * still wins.
 */
export function resolve4547Info(inputs: ResolverInputs): Form4547FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const dependents = getDependentFacts(inputs.facts);
  const children = getTrumpAccountElectionFacts(inputs.facts)
    .map((election) => childOf(election, dependents))
    .filter(childIsOnForm);
  const copies = copiesOf(children).map((copy) => withSpouseGap(copy, joint));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_4547",
    fallbacks: [
      {
        rule: `fallback: a Trump account election for ${children.length} child(ren)`,
        value: children.length > 0,
        triggeredByFactKeys: children.flatMap((child) =>
          child.dependentKey ? [child.factKey, child.dependentKey] : [child.factKey],
        ),
      },
    ],
  });
  const files = mustFile.value === true;
  const printed = copies.filter((copy) => copy.gap === undefined);
  const childKeys = printed.flatMap((copy) => copy.children.flatMap(childMissingKeys));
  const preparer = preparerOf(inputs);
  const openKeys = [...childKeys, ...preparerMissingKeys(preparer)];
  const required = Object.assign(
    {},
    ...printed.map((copy) => partIInputs(inputs, copy)),
    Object.fromEntries(openKeys.map((key) => [key, undefined])),
  ) as Record<string, unknown>;
  return {
    mustFile: { "form-4547": mustFile },
    missingInputs: { "form-4547": files ? missingInputs(required) : [] },
    form4547Copies: files ? copies : undefined,
    form4547Preparer: files ? preparer : undefined,
  };
}
