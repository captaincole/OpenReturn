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
import { phone, ssnOf } from "../../values.js";
import type { Form4547FilingInfo } from "./filingInfo.js";
import {
  childIsOnForm,
  childMissingKeys,
  copiesOf,
  type Form4547Child,
  type Form4547Copy,
  type Form4547Elector,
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
    ssnNotValidForEmployment: person?.ssnNotValidForEmployment,
    dob: person?.dob,
    relationship: person?.relationship,
    usCitizenOrResident: person?.usCitizenOrResident,
    election: election.value,
  };
}

/* The elector's own identity keys: Part I names the elector (face-part-i::b01). */
const ELECTOR_KEYS = {
  taxpayer: {
    person: ["identity.name.first", "identity.name.last", "identity.ssn", "identity.dob"],
    middleInitial: "identity.name.middle_initial",
    middleName: "identity.name.middle",
    phone: "identity.phone",
    email: "identity.email",
  },
  spouse: {
    person: [SPOUSE_KEYS.firstName, SPOUSE_KEYS.lastName, SPOUSE_KEYS.ssn, SPOUSE_KEYS.dob],
    middleInitial: SPOUSE_KEYS.middleInitial,
    middleName: SPOUSE_KEYS.middleName,
    phone: SPOUSE_KEYS.phone,
    email: SPOUSE_KEYS.email,
  },
} as const;

/* A stated phone as its 10 digits; undefined when it is missing or not 10 digits. */
function phoneOf(raw: string | undefined): Form4547Elector["phone"] {
  try {
    return raw ? phone(raw) : undefined;
  } catch {
    return undefined;
  }
}

/* The elector's middle name, phone and email (lines.ts Form4547Elector). */
function electorLinesOf(inputs: ResolverInputs, copy: Form4547Copy): Form4547Elector {
  const keys = ELECTOR_KEYS[copy.elector];
  return {
    middleName: text(inputs, keys.middleName),
    phone: phoneOf(text(inputs, keys.phone)),
    email: text(inputs, keys.email),
  };
}

/*
 * Part I's answers for one elector: the home address is the return's, the
 * person, phone and email are the elector's. The full middle name is asked
 * when the elector has a middle initial: the name must "match your social
 * security card" (specific-instructions::b01). No initial means no middle name.
 */
function partIInputs(inputs: ResolverInputs, copy: Form4547Copy): Record<string, unknown> {
  const keys = ELECTOR_KEYS[copy.elector];
  const middle = text(inputs, keys.middleInitial) ? [keys.middleName] : [];
  const asked = [...keys.person, ...middle, "identity.address.county"];
  return {
    ...Object.fromEntries(asked.map((key) => [key, text(inputs, key)])),
    // A phone that is not 10 digits is asked again.
    [keys.phone]: phoneOf(text(inputs, keys.phone)),
  };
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
  const copies = copiesOf(children).map((copy) => ({
    ...withSpouseGap(copy, joint),
    electorLines: electorLinesOf(inputs, copy),
  }));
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
