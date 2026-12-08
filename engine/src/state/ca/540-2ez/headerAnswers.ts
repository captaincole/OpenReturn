/*
 * The stated answers of the Form 540 2EZ header and the paid preparer block:
 * the same facts Form 540 reads (facts/kinds/returnHeader.ts,
 * facts/kinds/returnPreparer.ts; state/ca/540/answers.ts). Form 540's slot is
 * empty when the 2EZ files in its place, so this form reads the facts itself.
 * Block ids are in ca-540-2ez-booklet-2025::sec:: unless named.
 */

import {
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  getDependentFacts,
  isClaimedDependent,
  type ForeignAddressFactValue,
  type PrincipalResidenceFactValue,
  type ReturnPreparerFactValue,
} from "../../../facts/index.js";
import { filingStatusOf, text, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form540HeaderAnswers } from "../540/filingInfo.js";
import {
  completesResidenceSection,
  type PrincipalResidenceInputs,
} from "../540/principalResidence.js";

const boolean = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null ? (value as T) : undefined;
};

export function headerAnswers(inputs: ResolverInputs): Form540HeaderAnswers {
  return {
    suffix: text(inputs, RETURN_HEADER_KEYS.suffix),
    spouseSuffix: text(inputs, RETURN_HEADER_KEYS.spouseSuffix),
    priorLastName: text(inputs, RETURN_HEADER_KEYS.priorLastName),
    spousePriorLastName: text(inputs, RETURN_HEADER_KEYS.spousePriorLastName),
    additionalAddressInformation: text(inputs, RETURN_HEADER_KEYS.additionalAddressInformation),
    privateMailbox: text(inputs, RETURN_HEADER_KEYS.privateMailbox),
    foreignAddress: record<ForeignAddressFactValue>(inputs, RETURN_HEADER_KEYS.foreignAddress),
    principalResidence: record<PrincipalResidenceFactValue>(
      inputs,
      RETURN_HEADER_KEYS.principalResidence,
    ),
    qualifyingSurvivingSpouseChildName: text(
      inputs,
      RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName,
    ),
    filedPriorYearResidentReturn: boolean(
      inputs,
      RETURN_HEADER_KEYS.filedPriorYearCaResidentReturn,
    ),
  };
}

/* What the county and principal residence section reads (540/principalResidence.ts). */
export function residenceInputsFromResolver(
  inputs: ResolverInputs,
  header: Form540HeaderAnswers,
): PrincipalResidenceInputs {
  const mailingSame = inputs.decisionByKey.get(
    "decisions.scope.mailing_same_as_principal_residence",
  );
  return {
    dateOfBirth: text(inputs, "identity.dob"),
    filedPriorYearResidentReturn: header.filedPriorYearResidentReturn,
    mailingSameAsResidence: typeof mailingSame === "boolean" ? mailingSame : undefined,
    foreignAddress: header.foreignAddress,
    principalResidence: header.principalResidence,
  };
}

/* The paid preparer who prepared the return; none on a self-prepared return. */
export const preparerOf = (inputs: ResolverInputs): ReturnPreparerFactValue | undefined =>
  record<ReturnPreparerFactValue>(inputs, RETURN_PREPARER_KEY);

/*
 * The header answers asked only when the return reaches them, as on Form 540:
 * the principal residence when the mailing address is not the residence
 * ("If your principal/physical residence address at the time of filing is
 * different from the address at the top of this form, provide the address",
 * principal-residence::b01), and the child's name of a qualifying surviving
 * spouse with no dependent ("If the child isn't claimed as your dependent,
 * enter the child's name", qualifying-surviving-spouse-rdp::b01).
 */
export function askedHeaderAnswers(
  inputs: ResolverInputs,
  header: Form540HeaderAnswers,
): Record<string, unknown> {
  const residenceDiffers =
    inputs.decisionByKey.get("decisions.scope.mailing_same_as_principal_residence") === false &&
    completesResidenceSection(residenceInputsFromResolver(inputs, header));
  const noDependent =
    getDependentFacts(inputs.facts).filter((fact) => isClaimedDependent(fact.dependent)).length ===
    0;
  const qssWithoutDependent =
    filingStatusOf(inputs) === "qualifying_surviving_spouse" && noDependent;
  return {
    ...(residenceDiffers
      ? { [RETURN_HEADER_KEYS.principalResidence]: header.principalResidence }
      : {}),
    ...(qssWithoutDependent
      ? {
          [RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName]:
            header.qualifyingSurvivingSpouseChildName,
        }
      : {}),
  };
}
