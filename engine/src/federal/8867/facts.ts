/*
 * The paid preparer's two facts, read field by field. A field that is not
 * stated, or not of its kind, is undefined, so its line stays blank and the
 * resolver asks for the fact again.
 */

import { CA_EITC_DUE_DILIGENCE_KEYS, FORM_8867_KEYS } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { NOT_APPLICABLE, type Answers, type Preparer } from "./lines.js";

type Raw = Record<string, unknown>;

const filled = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const answer = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;
const answerOrNotApplicable = (value: unknown) =>
  value === NOT_APPLICABLE ? NOT_APPLICABLE : answer(value);
const documents = (value: unknown): string[] | undefined =>
  Array.isArray(value) && value.every((each) => typeof each === "string")
    ? (value as string[])
    : undefined;

function rawOf(inputs: ResolverInputs, key: string): Raw | undefined {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Raw)
    : undefined;
}

/*
 * The header's preparer: Form 8867's own fact, else the name and PTIN of FTB
 * 3596's preparer, who determined the California EITC on the same return.
 * Undefined while neither fact is stated.
 */
export function preparerOf(inputs: ResolverInputs): Preparer | undefined {
  const raw =
    rawOf(inputs, FORM_8867_KEYS.preparer) ?? rawOf(inputs, CA_EITC_DUE_DILIGENCE_KEYS.preparer);
  if (raw === undefined) return undefined;
  return { name: filled(raw.name), ptin: filled(raw.ptin) };
}

/* Lines 1 to 15; undefined while the fact is not stated. */
export function answersOf(inputs: ResolverInputs): Answers | undefined {
  const raw = rawOf(inputs, FORM_8867_KEYS.answers);
  if (raw === undefined) return undefined;
  return {
    usedTaxYearInformation: answer(raw.usedTaxYearInformation),
    completedCreditWorksheets: answer(raw.completedCreditWorksheets),
    satisfiedKnowledge: answer(raw.satisfiedKnowledge),
    informationAppearedIncorrect: answer(raw.informationAppearedIncorrect),
    madeReasonableInquiries: answer(raw.madeReasonableInquiries),
    documentedInquiries: answer(raw.documentedInquiries),
    satisfiedRecordRetention: answer(raw.satisfiedRecordRetention),
    documentsReliedOn: documents(raw.documentsReliedOn),
    askedForSubstantiation: answer(raw.askedForSubstantiation),
    askedAboutEarlierDisallowance: answer(raw.askedAboutEarlierDisallowance),
    askedScheduleCQuestions: answer(raw.askedScheduleCQuestions),
    eicEligibilityDetermined: answer(raw.eicEligibilityDetermined),
    askedChildResidency: answer(raw.askedChildResidency),
    explainedEicTiebreakerRules: answerOrNotApplicable(raw.explainedEicTiebreakerRules),
    qualifyingPersonsAreUsDependents: answer(raw.qualifyingPersonsAreUsDependents),
    explainedCtcResidencyRule: answer(raw.explainedCtcResidencyRule),
    explainedDivorcedParentsRules: answerOrNotApplicable(raw.explainedDivorcedParentsRules),
    aotcSubstantiationProvided: answer(raw.aotcSubstantiationProvided),
    hohEligibilityDetermined: answer(raw.hohEligibilityDetermined),
    certifiesAnswers: answer(raw.certifiesAnswers),
  };
}
