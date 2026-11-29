import {
  FOREIGN_TAX_CREDIT_KEYS,
  getContestedForeignTaxFacts,
  getStatedForeignTaxFacts,
  isStatedForeignTaxKey,
  isTwoLetterCode,
  makeProvisionalCreditElectionKey,
  type ContestedForeignTaxFact,
  type StatedForeignTaxFact,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import type { Form7204Contest, Form7204FilingInfo, Form7204Remittance } from "./filingInfo.js";
import { referenceCounters, referenceIdOf } from "./lines.js";

const NO_CONTEST =
  "Form 7204 files by decision, but no contested foreign tax fact states the tax it makes the election for.";
/*
 * "file Form 7204 together with the Form 1116 or Form 1118"
 * (irs-7204-inst-2025::sec::how-to-file::b01): the election is for a credit.
 */
const NO_FORM_1116 =
  "Form 7204 files with Form 1116 (irs-7204-inst-2025::sec::how-to-file::b01), and Form 1116 does not file on this return: the contested tax is not claimed as a credit.";
const NOT_STATED = (key: string) =>
  `The contested tax names ${key}, which is not a stated foreign tax: line 6e needs each remittance's amount in local currency and its date, which only a stated foreign tax holds.`;
const NAMED_TWICE = (key: string) =>
  `The stated foreign tax ${key} is named by an earlier contested tax too: each remittance belongs to one Form 7204.`;
const TWO_COUNTRIES =
  "The named stated foreign taxes are paid to more than one country: one Form 7204 is for one tax of one country (irs-7204-inst-2025::sec::line-6c::b03, line-6d::b01).";

/* Why one contest's content lines are gaps, if they are. */
function contestGap(
  fact: ContestedForeignTaxFact,
  remittances: Form7204Remittance[],
  namedEarlier: ReadonlySet<string>,
): string | undefined {
  const keys = fact.value.foreignTaxKeys ?? [];
  const notStated = keys.find((key) => !isStatedForeignTaxKey(key));
  if (notStated !== undefined) return NOT_STATED(notStated);
  const twice = keys.find((key) => namedEarlier.has(key));
  if (twice !== undefined) return NAMED_TWICE(twice);
  const countries = new Set(remittances.map((each) => each.country.trim().toUpperCase()));
  return countries.size > 1 ? TWO_COUNTRIES : undefined;
}

function remittancesOf(fact: ContestedForeignTaxFact, stated: StatedForeignTaxFact[]) {
  const keys = fact.value.foreignTaxKeys ?? [];
  const found = keys
    .map((key) => stated.find((each) => each.key === key))
    .filter((each): each is StatedForeignTaxFact => each !== undefined);
  const remittances: Form7204Remittance[] = found.map(({ key, value }) => ({
    factKey: key,
    amount: value.foreignTaxInForeignCurrency,
    date: value.datePaid,
    country: value.country,
  }));
  return { remittances, waiting: found.length < keys.length };
}

/* The printed contests, each with its remittances, its gap and its line 6c reference ID. */
function contestsOf(facts: ContestedForeignTaxFact[], inputs: ResolverInputs): Form7204Contest[] {
  const stated = getStatedForeignTaxFacts(inputs.facts);
  const named = new Set<string>();
  const contests = facts.map((fact) => {
    const { remittances, waiting } = remittancesOf(fact, stated);
    const gap = contestGap(fact, remittances, named);
    for (const key of fact.value.foreignTaxKeys ?? []) named.add(key);
    return { ...fact, remittances, remittanceWaiting: waiting, gap };
  });
  const coded = contests.filter((contest) => isTwoLetterCode(contest.value.countryCode));
  const counters = referenceCounters(coded.map((contest) => contest.value.countryCode as string));
  return contests.map((contest) => {
    const index = coded.indexOf(contest);
    const code = contest.value.countryCode as string;
    return index === -1
      ? contest
      : { ...contest, referenceId: referenceIdOf(code, counters[index]) };
  });
}

/*
 * What a printed contest waits on: its election, the fact itself while an answer
 * inside it is missing or a named key is no stated foreign tax key, and each
 * named stated foreign tax that is not recorded.
 */
function waitsOn(
  contest: ContestedForeignTaxFact,
  inputs: ResolverInputs,
): Record<string, unknown> {
  const electionKey = makeProvisionalCreditElectionKey(contest.key);
  const keys = contest.value.foreignTaxKeys ?? [];
  const absent = keys.filter((key) => isStatedForeignTaxKey(key) && !inputs.factByKey.has(key));
  return {
    [electionKey]: inputs.factByKey.get(electionKey),
    ...(contest.missing.length > 0 ? { [contest.key]: undefined } : {}),
    ...Object.fromEntries(absent.map((key) => [key, undefined])),
  };
}

/*
 * Who files: "Any taxpayer that elects to claim a provisional credit under
 * Regulations section 1.905-1(c)(3) or 1.905-1(d)(4)"
 * (irs-7204-inst-2025::sec::who-must-file::b01). Each contested tax files one
 * form when the election is true, and while it is not answered yet (the form
 * lists it); false files none. The decision still wins, both ways.
 *
 * DECISION (2026-11-28, by the author, 7204-1): one Form 7204 for each
 * contested tax, not one for each contest. The form face says "If you have
 * more than one contest with respect to the tax year described in item 1,
 * complete a separate Form 7204 for each contest"
 * (irs-7204-face-2025::sec::face-page-1::b02); the regulation lets one
 * agreement describe "the foreign tax or taxes being contested"
 * (cfr-26-2025::sec::s1.905-1::d-4-ii-B). The instructions say "If the same
 * contest covers more than one foreign income tax, a separate Form 7204 should
 * be filed for each tax" (irs-7204-inst-2025::sec::line-6c::b03). The engine
 * follows the instructions: the form's own instructions decide how it is
 * filled, and lines 6c to 6e hold one tax's reference ID, country and amount.
 */
export function resolve7204Info(inputs: ResolverInputs): Form7204FilingInfo {
  const elected = getContestedForeignTaxFacts(inputs.facts).filter(
    (fact) => inputs.factByKey.get(makeProvisionalCreditElectionKey(fact.key)) !== false,
  );
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_7204",
    fallbacks: [
      {
        rule: `fallback: ${elected.length} contested foreign tax(es) with the provisional credit election made or to answer`,
        value: elected.length > 0,
        triggeredByFactKeys: elected.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { "form-7204": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-7204": [] } };
  const files1116 = resolve1116Info(inputs).mustFile?.["form-1116"]?.value === true;
  const waiting = Object.assign({}, ...elected.map((fact) => waitsOn(fact, inputs)));
  return {
    ...filed,
    missingInputs: { "form-7204": missingInputs(waiting) },
    form7204Contests: contestsOf(elected, inputs),
    form7204Gap: elected.length === 0 ? NO_CONTEST : files1116 ? undefined : NO_FORM_1116,
    form7204ClaimAccrued: inputs.factByKey.get(FOREIGN_TAX_CREDIT_KEYS.claimAccrued) === true,
  };
}
