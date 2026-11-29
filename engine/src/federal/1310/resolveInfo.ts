import {
  DATE_OF_DEATH_KEYS,
  DECEDENTS,
  getDeceasedRefundClaimFacts,
  makeDeceasedRefundClaimFactKey,
  readDateOfDeath,
  type DateOfDeath,
  type DeceasedRefundClaimFact,
  type Decedent,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form1310Copy, Form1310FilingInfo } from "./filingInfo.js";
import { partOneLineOf, partTwoOf } from "./lines.js";
import { claimantComplete, claimantOf, personOnReturn } from "./people.js";

type DatesOfDeath = Partial<Record<Decedent, DateOfDeath>>;

function datesOfDeathOf(inputs: ResolverInputs): DatesOfDeath {
  const dates: DatesOfDeath = {};
  for (const decedent of DECEDENTS) {
    const date = readDateOfDeath(inputs.factByKey.get(DATE_OF_DEATH_KEYS[decedent]));
    if (date !== undefined) dates[decedent] = date;
  }
  return dates;
}

/* One claim's form and the answers it reads; undefined when the claim files no Form 1310. */
function copyOf(
  inputs: ResolverInputs,
  fact: DeceasedRefundClaimFact,
  dates: DatesOfDeath,
): { copy: Form1310Copy; required: Record<string, unknown> } | undefined {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  // The spouse is on the return only when it is a joint return.
  if (fact.decedent === "spouse" && !joint) return undefined;
  const line = partOneLineOf(fact.value, joint);
  if (line === undefined) return undefined;
  const decedent = personOnReturn(inputs, fact.decedent);
  const { claimant, required: claimantRequired } = claimantOf(inputs, fact.decedent, fact.value);
  const partTwo = line === "C" ? partTwoOf(fact.value) : undefined;
  const complete = claimantComplete(claimant) && (line !== "C" || partTwo !== undefined);
  const copy: Form1310Copy = {
    decedent: fact.decedent,
    factKey: fact.key,
    line,
    decedentName: decedent.name,
    decedentSsn: decedent.ssn,
    dateOfDeath: dates[fact.decedent],
    claimant,
    partTwo,
  };
  const required = {
    [DATE_OF_DEATH_KEYS[fact.decedent]]: dates[fact.decedent],
    ...decedent.required,
    ...claimantRequired,
    [fact.key]: complete ? fact.value : undefined,
  };
  return { copy, required };
}

/*
 * Who files: a person who claims a refund due a decedent on the return, when
 * line A, B or C of the form applies (irs-1310-form-2025::sec::who-must-file::b01;
 * lines.ts partOneLineOf). A surviving spouse on a joint return, and a personal
 * representative on the original return with the court certificate attached,
 * file none. Line C attaches to the return that claims the refund, so the form
 * names Form 1040 line 35a in `filesOnlyWithAmountOn` (bindings.ts); line B
 * claims on Form 1040-X or Form 843, so its box keeps the form too. Both
 * spouses deceased on a joint return: one form for each (specific-instructions::b01),
 * the copies spec in federal/index.ts. The explicit decision wins.
 */
export function resolve1310Info(inputs: ResolverInputs): Form1310FilingInfo {
  const dates = datesOfDeathOf(inputs);
  const claims = getDeceasedRefundClaimFacts(inputs.factByKey);
  const filed = claims.flatMap((fact) => copyOf(inputs, fact, dates) ?? []);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_1310",
    fallbacks: [
      {
        rule: `fallback: ${filed.length} refund claim(s) for a decedent that Form 1310 line A, B or C covers`,
        value: filed.length > 0,
        triggeredByFactKeys: filed.map(({ copy }) => copy.factKey),
      },
    ],
  });
  // Filed by the decision with no claim that the form covers: the claim is the answer it waits on.
  const required =
    filed.length > 0
      ? Object.assign({}, ...filed.map((entry) => entry.required))
      : { [makeDeceasedRefundClaimFactKey("taxpayer")]: undefined };
  return {
    mustFile: { "form-1310": resolution },
    missingInputs: { "form-1310": resolution.value === true ? missingInputs(required) : [] },
    datesOfDeath: dates,
    form1310Copies: filed.map(({ copy }) => copy),
  };
}
