import {
  getPuertoRicoResidence,
  makeSaversCreditFactKey,
  PUERTO_RICO_RESIDENCE_KEY,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  filesByItsLinesFallback,
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { agiFloor } from "../schedule-eic/possible.js";
import type { Form8880Column, Form8880FilingInfo } from "./filingInfo.js";
import { agiLimit } from "./lines.js";
import {
  canTakeCredit,
  dobKeyOf,
  hasPotentialContribution,
  personOf,
  unplacedDeferralW2Keys,
  type Person,
} from "./people.js";

/* Line 4 of one column: the person's distributions, and on a joint return the spouse's too. */
function distributionsOf(person: Person, other: Person | undefined): number {
  const own = sum(person.distributions2025, person.fact?.otherDistributions);
  if (other === undefined) return own;
  // The Exception (irs-8880-form-2025::sec::line-4::b02): not the spouse's from a year filed separately.
  return sum(
    own,
    other.distributions2025,
    other.fact?.otherDistributions,
    -sum(other.fact?.otherDistributionsInSeparateYears),
  );
}

/*
 * One column. On a joint return line 4 needs both people's answers
 * (irs-8880-form-2025::sec::line-4::b02: "include both spouses' amounts in both columns").
 */
function columnOf(person: Person, other: Person | undefined, blocked: boolean): Form8880Column {
  const eligible = canTakeCredit(person);
  if (eligible === false || !hasPotentialContribution(person)) return { kind: "blank" };
  if (
    blocked ||
    eligible === undefined ||
    person.codeGWaits ||
    (other !== undefined && other.fact === undefined)
  ) {
    return { kind: "waits" };
  }
  return {
    kind: "counts",
    inputs: {
      iraAndAbleContributions: person.iraAndAbleContributions,
      electiveDeferrals: person.electiveDeferrals,
      distributions: distributionsOf(person, other),
    },
  };
}

/*
 * Line 8 adds excluded income from Puerto Rico (26 U.S.C. 25B(e), section 933;
 * irs-pub-590a-2025::sec::retirement-savings::b03): the excludedIncome of the
 * puerto_rico.residence fact, the Schedule 8812 line 2a amount.
 */
function puertoRicoExcluded(inputs: ResolverInputs): number | "waits" | undefined {
  const residence = getPuertoRicoResidence(inputs.facts);
  if (residence === undefined) return undefined;
  return residence.excludedIncome === undefined ? "waits" : roundDollars(residence.excludedIncome);
}

/* The answers the form reads: each person's fact (including code G breakdown), contributor DOB, unplaced W-2s, and Puerto Rico excluded income. */
function requiredAnswers(
  people: Person[],
  unplaced: string[],
  puertoRico: number | "waits" | undefined,
): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const person of people) {
    const eligible = canTakeCredit(person);
    answers[makeSaversCreditFactKey(person.owner)] =
      eligible !== false && person.codeGWaits ? undefined : person.fact;
    if (hasPotentialContribution(person)) answers[dobKeyOf(person.owner)] = person.bornInTime;
  }
  for (const key of unplaced) answers[key] = undefined;
  if (puertoRico === "waits") answers[PUERTO_RICO_RESIDENCE_KEY] = undefined;
  return answers;
}

/*
 * Who files (irs-8880-form-2025::sec::who-can-take-this-credit::b01): a person on
 * the return made a contribution (or has W-2 box 12 code G waiting to be
 * classified), no fact rules that person out, and AGI may be under the limit.
 * On the first pass, agiFloor errs toward filing when facts alone bound AGI
 * under the limit. When agiFloor is undefined (an open business, rental or HSA
 * amount) or over the limit because of Schedule 1 deductions/losses, the spec's
 * filesWhenItsLines (whoFilesByLines.ts) tests the settled Form 1040 line 11a
 * and files Form 8880 through filesByItsLinesFallback. The explicit decision
 * still wins. Column (b) is for a joint return only
 * (irs-8880-form-2025::sec::specific-instructions::b01).
 */
export function resolve8880Info(inputs: ResolverInputs): Form8880FilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const you = personOf(inputs, "taxpayer");
  const spouse = joint ? personOf(inputs, "spouse") : undefined;
  const people = spouse === undefined ? [you] : [you, spouse];
  const unplaced = joint ? unplacedDeferralW2Keys(inputs) : [];
  const contributors = people.filter((person) => hasPotentialContribution(person));
  const candidates = contributors.filter((person) => canTakeCredit(person) !== false);
  const hasCandidate = candidates.length > 0 || unplaced.length > 0;
  const floor = agiFloor(inputs, joint);
  // When floor is undefined or omits Schedule 1 deductions/losses, filesWhenItsLines tests settled line 11a.
  const agiMayQualify =
    floor !== undefined && floor <= agiLimit(status ?? "married_filing_jointly");
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8880",
    fallbacks: [
      {
        rule: `fallback: ${candidates.length} person(s) with a qualified retirement contribution, AGI may be under the limit`,
        value: hasCandidate && agiMayQualify,
        triggeredByFactKeys: unplaced,
      },
      filesByItsLinesFallback(inputs, "form-8880"),
    ],
  });
  const blocked = unplaced.length > 0;
  const puertoRico = puertoRicoExcluded(inputs);
  return {
    mustFile: { "form-8880": resolution },
    missingInputs: {
      "form-8880":
        resolution.value === true
          ? missingInputs(requiredAnswers(people, unplaced, puertoRico))
          : [],
    },
    form8880Columns: {
      you: columnOf(you, spouse, blocked),
      spouse: spouse === undefined ? { kind: "blank" } : columnOf(spouse, you, blocked),
    },
    form8880MayFile: hasCandidate,
    form8880PuertoRicoExcluded: puertoRico,
  };
}
