/*
 * The paid preparer's two facts, read field by field. A field that is not
 * stated, or not of its kind, is undefined, so its line stays blank and the
 * resolver asks for the fact again.
 */

import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  CA_PREPARER_LICENSE_TYPES,
  type CaPreparerLicenseType,
} from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { NOT_APPLICABLE, type Answers, type Preparer } from "./lines.js";

type Raw = Record<string, unknown>;

const LICENSE_TYPES: ReadonlySet<unknown> = new Set(CA_PREPARER_LICENSE_TYPES);

const filled = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const answer = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;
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

/* Line 1; undefined while the fact is not stated. */
export function preparerOf(inputs: ResolverInputs): Preparer | undefined {
  const raw = rawOf(inputs, CA_EITC_DUE_DILIGENCE_KEYS.preparer);
  if (raw === undefined) return undefined;
  return {
    name: filled(raw.name),
    ptin: filled(raw.ptin),
    licenseType: LICENSE_TYPES.has(raw.licenseType)
      ? (raw.licenseType as CaPreparerLicenseType)
      : undefined,
    licenseTypeOther: filled(raw.licenseTypeOther),
    licenseState: filled(raw.licenseState),
    licenseNumber: filled(raw.licenseNumber),
  };
}

/* Lines 2 to 10; undefined while the fact is not stated. */
export function answersOf(inputs: ResolverInputs): Answers | undefined {
  const raw = rawOf(inputs, CA_EITC_DUE_DILIGENCE_KEYS.answers);
  if (raw === undefined) return undefined;
  const tiebreaker = raw.explainedTiebreakerRules;
  return {
    completedForm3514: answer(raw.completedForm3514),
    completedWorksheet: answer(raw.completedWorksheet),
    satisfiedKnowledge: answer(raw.satisfiedKnowledge),
    informationAppearedIncorrect: answer(raw.informationAppearedIncorrect),
    madeReasonableInquiries: answer(raw.madeReasonableInquiries),
    documentedInquiries: answer(raw.documentedInquiries),
    satisfiedRecordRetention: answer(raw.satisfiedRecordRetention),
    documentsReliedOn: documents(raw.documentsReliedOn),
    askedForSubstantiation: answer(raw.askedForSubstantiation),
    askedSelfEmploymentQuestions: answer(raw.askedSelfEmploymentQuestions),
    eligibleForChildrenClaimed: answer(raw.eligibleForChildrenClaimed),
    askedChildResidency: answer(raw.askedChildResidency),
    explainedTiebreakerRules: tiebreaker === NOT_APPLICABLE ? NOT_APPLICABLE : answer(tiebreaker),
    certifiesAnswers: answer(raw.certifiesAnswers),
  };
}
