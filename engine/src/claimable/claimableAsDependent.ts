/*
 * Someone can claim the filer, or the spouse on a joint return, as a
 * dependent: Form 1040 line 12a, Form 540 and 540NR line 6, Form 540 2EZ line
 * 6, Form 8889 line 3 and the forms that read the same question. Several fact
 * keys hold the answer, each where one form asks it; every reader reads them
 * all here, so the forms agree.
 */

import { bornBeforeJan2Of } from "../birthDate.js";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HEALTH_COVERAGE_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  CLEAN_VEHICLE_KEYS,
  EIC_KEYS,
  ELDERLY_OR_DISABLED_KEYS,
  QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
} from "../facts/index.js";
import { magiUpperBound } from "../federal/8960/mustFile.js";
import { text, type ResolverInputs } from "../resolverInputs.js";

/* "A student under age 24 at the end of the year": born after January 1, 2002 (birthDate.ts). */
const UNDER_24_BORN_AFTER_JAN_1_OF = 2002;

export interface ClaimableAsDependent {
  /* The stated answer for the filer; undefined when none is stated. */
  taxpayer: boolean | undefined;
  /* The stated answer for the spouse; it counts on a joint return, and on a separate return for line 8's blind spouse. */
  spouse: boolean | undefined;
  /* A sign is present for a person on the return and no answer is stated: the lines wait. */
  waits: boolean;
  /* The keys to ask while they wait, for a resolver's missingInputs (each value undefined). */
  question: Record<string, undefined>;
}

const booleanFact = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

/* A yes to any of the answers is a yes; no yes and one no is a no. */
function anyYes(answers: Array<boolean | undefined>): boolean | undefined {
  if (answers.includes(true)) return true;
  return answers.includes(false) ? false : undefined;
}

/*
 * The filer's answer. Form 540's own key, Form 8615's for the child who files,
 * Form 8936's, FTB 3853's (step 1, question 1) and the EIC's all ask whether
 * someone can claim the filer. The EIC's names "you (or your spouse if filing
 * jointly)", so it counts for the filer only on a return that is not joint.
 * Schedule 1 line 21's asks whether the filer is claimed: a yes means someone
 * can claim the filer, and a no does not mean no one can ("even if they chose
 * not to", ca-540-inst-2025::sec::line-6-can-be-claimed-as-dependent::b01).
 */
function statedTaxpayer(inputs: ResolverInputs, joint: boolean): boolean | undefined {
  const claimed = booleanFact(inputs, STUDENT_LOAN_KEYS.claimedAsDependent);
  return anyYes([
    booleanFact(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer),
    booleanFact(inputs, CHILD_UNEARNED_INCOME_KEYS.claimableAsDependent),
    booleanFact(inputs, CLEAN_VEHICLE_KEYS.claimableAsDependent),
    booleanFact(inputs, CA_HEALTH_COVERAGE_KEYS.claimableAsDependent),
    joint ? undefined : booleanFact(inputs, EIC_KEYS.claimableAsDependent),
    !joint && claimed === true ? true : undefined,
  ]);
}

/* The stated answers alone, for a form that asks the question of every filer (Form 540 2EZ). */
export function statedClaimable(
  inputs: ResolverInputs,
  joint: boolean,
): Pick<ClaimableAsDependent, "taxpayer" | "spouse"> {
  return {
    taxpayer: statedTaxpayer(inputs, joint),
    spouse: booleanFact(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse),
  };
}

/*
 * A sign that someone could claim the person; the answer is asked only then.
 * The qualifying child's age test: "Under age 24 at the end of 2025, a
 * full-time student" or "Any age and permanently and totally disabled"
 * (irs-1040-inst-2025::sec::who-qualifies-as-your::b02; Pub. 501,
 * irs-pub-501-2025::sec::age-test::b01). The only disability fact for a filer
 * is Schedule R's "retired on permanent and total disability". The qualifying
 * relative: "Who had gross income of less than $5,200 in 2025"
 * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01), tested with the
 * income bound of Form 8960 (magiUpperBound), which counts the return's income
 * facts (both spouses' on a joint return). See the DECISION above
 * claimableAsDependent.
 */
function signFor(inputs: ResolverInputs, person: "taxpayer" | "spouse", lowIncome: () => boolean) {
  const dob = text(inputs, person === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob);
  if (bornBeforeJan2Of(dob, UNDER_24_BORN_AFTER_JAN_1_OF) === false) return true;
  const disabledKey =
    person === "taxpayer"
      ? ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability
      : ELDERLY_OR_DISABLED_KEYS.spouseRetiredOnDisability;
  if (booleanFact(inputs, disabledKey) === true) return true;
  return lowIncome();
}

/*
 * DECISION (2026-12-10, by the author, claimable-1): ask whether someone can claim
 * the filer only when the return shows a sign that someone could. Form 1040:
 * "If you or your spouse (if you are married and filing a joint return) can be
 * claimed as a dependent on someone else's return, check the appropriate
 * box(es) on line 12a" (irs-1040-inst-2025::sec::tax-and-credits::b01); Form
 * 540: "Check the box on line 6 if someone else can claim you or your
 * spouse/RDP as a dependent on their tax return, even if they chose not to"
 * (ca-540-inst-2025::sec::line-6-can-be-claimed-as-dependent::b01). Both
 * forms ask every filer; a person can be claimed only as a qualifying child
 * (under 19, a student under 24, or disabled) or a qualifying relative (gross
 * income under $5,200) (irs-1040-inst-2025::sec::who-qualifies-as-your::b02,
 * ::is-your-qualifying-relative::b01). The engine asks only when a person on
 * the return was under 24 at the end of 2025, is retired on permanent and total
 * disability, or the return's income bound is under $5,200; with no sign and
 * no answer, no one can claim the filer, as before. With a sign and no answer,
 * the answer is a missing input and the lines that read it wait. A joint
 * return can be claimed only when filed "only to claim a refund of withheld
 * income tax or estimated tax paid" (::tax-and-credits::b01); the engine asks
 * each spouse by the same signs and leaves that test to the answer. The reason
 * (the owner's choice): most filers are adults no one can claim, and a question
 * for every return would ask them all; the limits are in
 * federal/1040/QUESTIONS.md, item 12.
 */
export function claimableAsDependent(inputs: ResolverInputs, joint: boolean): ClaimableAsDependent {
  const { taxpayer, spouse } = statedClaimable(inputs, joint);
  let low: boolean | undefined;
  const lowIncome = () =>
    (low ??= magiUpperBound(inputs, joint) < QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT);
  const asks = [
    taxpayer === undefined && signFor(inputs, "taxpayer", lowIncome)
      ? CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer
      : undefined,
    joint && spouse === undefined && signFor(inputs, "spouse", lowIncome)
      ? CA_DEPENDENT_OF_ANOTHER_KEYS.spouse
      : undefined,
  ].filter((key) => key !== undefined);
  return {
    taxpayer,
    spouse,
    waits: asks.length > 0,
    question: Object.fromEntries(asks.map((key) => [key, undefined])),
  };
}
