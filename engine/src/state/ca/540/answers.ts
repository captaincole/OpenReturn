/*
 * The stated answers Form 540 reads beyond the shared ones of
 * resolve540Info (filingInfoResolvers.ts): the header answers, line 6, the
 * renter's credit record, lines 73, 91, 98 and 112, the contributions, the
 * refund accounts, the yes/no choices and the paid preparer. Each fact kind
 * says why it has no document. resolve540ReturnInfo is the form's resolver
 * (spec.ts): the shared one, plus these answers and the ones they make asked.
 */

import { claimableAsDependent } from "../../../claimable/claimableAsDependent.js";
import {
  BLINDNESS_KEYS,
  CA_CONTRIBUTION_CODES,
  CA_PAYMENT_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  caContributionAmount,
  caRefundDepositAccount,
  getDependentFacts,
  isClaimedDependent,
  K1_CATEGORY,
  k1FormOfKey,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  type CaRentersCreditFactValue,
  type CaThirdPartyDesigneeFactValue,
  type ForeignAddressFactValue,
  type PrincipalResidenceFactValue,
  type ReturnPreparerFactValue,
} from "../../../facts/index.js";
import { resolve540Info } from "../../../filingInfoResolvers.js";
import {
  californiaFilingStatusOf,
  missingInputs,
  num,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type {
  Form540Answers,
  Form540Elections,
  Form540FilingInfo,
  Form540HeaderAnswers,
} from "./filingInfo.js";
import { claimableOnReturn, rentersRecordComplete } from "./lines.js";
import { form540OtherTaxInputs } from "./otherTaxAnswers.js";
import {
  asksCounty,
  completesResidenceSection,
  type PrincipalResidenceInputs,
} from "./principalResidence.js";

const boolean = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null ? (value as T) : undefined;
};

function headerAnswers(inputs: ResolverInputs): Form540HeaderAnswers {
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

function elections(inputs: ResolverInputs): Form540Elections {
  return {
    voterInformation: boolean(inputs, CA_RETURN_ELECTION_KEYS.voterInformation),
    healthCoverageInformation: boolean(inputs, CA_RETURN_ELECTION_KEYS.healthCoverageInformation),
    organDonorTaxpayer: boolean(inputs, CA_RETURN_ELECTION_KEYS.organDonorTaxpayer),
    organDonorSpouse: boolean(inputs, CA_RETURN_ELECTION_KEYS.organDonorSpouse),
    thirdPartyDesignee: record<CaThirdPartyDesigneeFactValue>(
      inputs,
      CA_RETURN_ELECTION_KEYS.thirdPartyDesignee,
    ),
  };
}

function contributions(inputs: ResolverInputs): Form540Answers["contributions"] {
  return Object.fromEntries(
    CA_CONTRIBUTION_CODES.map((code) => [
      code,
      caContributionAmount(inputs.factByKey, code),
    ]).filter(([, amount]) => amount !== undefined),
  );
}

/*
 * Line 6: the answer every form shares (claimable/claimableAsDependent.ts), on
 * the California filing status. It is asked only when the return shows a sign
 * that someone could claim a person on it (claimable-1).
 */
function line6Answers(inputs: ResolverInputs) {
  const joint = californiaFilingStatusOf(inputs) === "married_filing_jointly";
  const found = claimableAsDependent(inputs, joint);
  return {
    claimableTaxpayer: found.taxpayer,
    claimableSpouse: found.spouse,
    claimableWaits: found.waits,
    claimableQuestion: found.question,
  };
}

/* The stated answers; Form 540NR reads the same ones (state/ca/540nr/answers.ts). */
export function statedForm540Answers(inputs: ResolverInputs): Form540Answers {
  return {
    header: headerAnswers(inputs),
    ...line6Answers(inputs),
    spouseItemizes: boolean(inputs, CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes),
    spouseNoGrossIncome: boolean(inputs, CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome),
    rentersRecord: record<CaRentersCreditFactValue>(inputs, CA_RENTERS_CREDIT_KEY),
    withholding592B: num(inputs, CA_RETURN_AMOUNT_KEYS.withholding592B),
    withholding593: num(inputs, CA_RETURN_AMOUNT_KEYS.withholding593),
    useTaxLookupTable: boolean(inputs, CA_RETURN_AMOUNT_KEYS.useTaxLookupTable),
    appliedTo2026EstimatedTax: num(inputs, CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax),
    interestAndPenalties: num(inputs, CA_RETURN_AMOUNT_KEYS.interestAndPenalties),
    contributions: contributions(inputs),
    depositAccount1: caRefundDepositAccount(inputs.factByKey, 1),
    depositAccount2: caRefundDepositAccount(inputs.factByKey, 2),
    elections: elections(inputs),
    preparer: record<ReturnPreparerFactValue>(inputs, RETURN_PREPARER_KEY),
  };
}

/*
 * The answers these lines ask for, each only when the return reaches it: the
 * residence when the mailing address is not the residence, the amount for line
 * 98 when the refund is not all refunded, a renter's credit record that was
 * started but stops short, and the name of a qualifying surviving spouse's
 * child who is not a dependent.
 */
function askedAnswers(inputs: ResolverInputs, found: Form540Answers): Record<string, unknown> {
  const status = californiaFilingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const decision = (key: string) => inputs.decisionByKey.get(key);
  const renters = found.rentersRecord;
  const noDependent =
    getDependentFacts(inputs.facts).filter((fact) => isClaimedDependent(fact.dependent)).length ===
    0;
  return {
    ...(decision("decisions.scope.mailing_same_as_principal_residence") === false &&
    completesResidenceSection(residenceInputs(inputs, found))
      ? { [RETURN_HEADER_KEYS.principalResidence]: found.header.principalResidence }
      : {}),
    ...(decision("decisions.refund.refund_full_overpayment_ca") === false
      ? { [CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax]: found.appliedTo2026EstimatedTax }
      : {}),
    ...(renters !== undefined &&
    !rentersRecordComplete(renters, status, claimableOnReturn(found, joint))
      ? { [CA_RENTERS_CREDIT_KEY]: undefined }
      : {}),
    ...(status === "qualifying_surviving_spouse" && noDependent
      ? {
          [RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName]:
            found.header.qualifyingSurvivingSpouseChildName,
        }
      : {}),
  };
}

/*
 * A separate return asks whether the spouse/RDP itemizes (line 18), and, when
 * the spouse is blind, whether the spouse had no gross income (line 8)
 * (facts/kinds/caSeparateReturnSpouse.ts).
 */
function separateReturnAnswers(inputs: ResolverInputs, found: Form540Answers) {
  if (californiaFilingStatusOf(inputs) !== "married_filing_separately") return {};
  const spouseBlind = inputs.factByKey.get(BLINDNESS_KEYS.spouse) === true;
  return {
    [CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes]: found.spouseItemizes,
    ...(spouseBlind
      ? { [CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome]: found.spouseNoGrossIncome }
      : {}),
  };
}

/*
 * Line 72: a Schedule K-1 (541) or (100S) can report California estimated tax
 * paid for the taxpayer (ca-540-inst-2025::sec::line-72-2025-california-estimated-tax-and-other-payments::b01).
 * Asked when the return holds a K-1 from an estate or trust (Form 1041) or an
 * S corporation (Form 1120-S); 0 is an answer.
 */
export function k1PaymentAnswer(inputs: ResolverInputs): Record<string, unknown> {
  const entityK1 = inputs.facts.some((fact) => {
    const form = fact.category === K1_CATEGORY ? k1FormOfKey(fact.key) : undefined;
    return form === "1041" || form === "1120-S";
  });
  return entityK1
    ? { [CA_PAYMENT_KEYS.k1EstimatedTax]: num(inputs, CA_PAYMENT_KEYS.k1EstimatedTax) }
    : {};
}

/*
 * Line 91 with the Estimated Use Tax Lookup Table: the table gives an amount
 * above zero, so the worksheet amount may be left out (0) and the zero box's
 * reason is not asked.
 */
const TABLE_MAKES_OPTIONAL = new Set([
  "use_tax.owed_amount",
  "decisions.scope.use_tax_zero_reason",
]);

/* What the county and residence section reads (principalResidence.ts). */
function residenceInputs(inputs: ResolverInputs, found: Form540Answers): PrincipalResidenceInputs {
  const mailingSame = inputs.decisionByKey.get(
    "decisions.scope.mailing_same_as_principal_residence",
  );
  return {
    dateOfBirth: text(inputs, "identity.dob"),
    filedPriorYearResidentReturn: found.header.filedPriorYearResidentReturn,
    mailingSameAsResidence: typeof mailingSame === "boolean" ? mailingSame : undefined,
    foreignAddress: found.header.foreignAddress,
    principalResidence: found.header.principalResidence,
  };
}

/*
 * The shared answers this return does not ask: the county and the mailing
 * box when the section is left blank, and the county abroad.
 */
function notAsked(inputs: ResolverInputs, found: Form540Answers): Set<string> {
  const residence = residenceInputs(inputs, found);
  return new Set([
    ...(found.useTaxLookupTable ? TABLE_MAKES_OPTIONAL : []),
    ...(completesResidenceSection(residence)
      ? []
      : ["decisions.scope.mailing_same_as_principal_residence"]),
    ...(asksCounty(residence) ? [] : ["identity.address.county"]),
  ]);
}

export function resolve540ReturnInfo(inputs: ResolverInputs): Form540FilingInfo {
  const shared = resolve540Info(inputs);
  if (shared.mustFile?.["form-540"]?.value !== true) return shared;
  const found = statedForm540Answers(inputs);
  const sharedMissing = shared.missingInputs?.["form-540"] ?? [];
  const skipped = notAsked(inputs, found);
  const kept = sharedMissing.filter((key) => !skipped.has(key));
  const { otherTaxes, asked } = form540OtherTaxInputs(inputs);
  return {
    ...shared,
    missingInputs: {
      ...shared.missingInputs,
      "form-540": [
        ...kept,
        ...missingInputs({
          // Line 6: asked only with a sign that someone could claim a person (claimable-1).
          ...found.claimableQuestion,
          ...askedAnswers(inputs, found),
          ...separateReturnAnswers(inputs, found),
          ...asked,
          ...k1PaymentAnswer(inputs),
        }),
      ],
    },
    form540Answers: found,
    form540OtherTaxes: otherTaxes,
  };
}
