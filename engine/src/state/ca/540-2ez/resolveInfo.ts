import { statedClaimable } from "../../../claimable/claimableAsDependent.js";
import {
  CA_CONTRIBUTION_CODES,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RESIDENCY_DECISION_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  SPOUSE_KEYS,
  caContributionAmount,
  caRefundDepositAccount,
  isDividendFactKey,
  isInterestFactKey,
  isRetirementDistributionFactKey,
  type CaRentersCreditFactValue,
  type CaThirdPartyDesigneeFactValue,
} from "../../../facts/index.js";
import { refundAccountOf } from "../../../federal/8888/accounts.js";
import { sumOrBlank } from "../../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { asksCounty, completesResidenceSection } from "../540/principalResidence.js";
import { hsaEarningsAnswers } from "../schedule-ca/hsaEarnings.js";
import type { Ca2EZElections, Ca2EZInputs, Form540TwoEZFilingInfo } from "./filingInfo.js";
import {
  askedHeaderAnswers,
  headerAnswers,
  preparerOf,
  residenceInputsFromResolver,
} from "./headerAnswers.js";
import { form540TwoEZMustFile } from "./mustFile.js";
import { factQualification } from "./qualification.js";
import { rentersRecordComplete } from "./rentersCredit.js";

type Box = Record<string, unknown>;

const boxes = (inputs: ResolverInputs, category: string, isKey: (key: string) => boolean): Box[] =>
  factsInCategory(inputs, category)
    .filter((row) => isKey(row.key))
    .map((row) => row.value as Box);

/* A 1099-R state box that names California, or none (state/ca/540/withholding.ts). */
const californiaOrUnstated = (state: unknown) =>
  typeof state !== "string" || state.trim() === "" || state.trim().toUpperCase().startsWith("CA");

const boolean = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

function elections(inputs: ResolverInputs): Ca2EZElections {
  const designee = inputs.factByKey.get(CA_RETURN_ELECTION_KEYS.thirdPartyDesignee);
  return {
    voterInformation: boolean(inputs, CA_RETURN_ELECTION_KEYS.voterInformation),
    healthCoverageInformation: boolean(inputs, CA_RETURN_ELECTION_KEYS.healthCoverageInformation),
    organDonorTaxpayer: boolean(inputs, CA_RETURN_ELECTION_KEYS.organDonorTaxpayer),
    organDonorSpouse: boolean(inputs, CA_RETURN_ELECTION_KEYS.organDonorSpouse),
    thirdPartyDesignee:
      typeof designee === "object" && designee !== null
        ? (designee as CaThirdPartyDesigneeFactValue)
        : undefined,
  };
}

/* The amounts the documents give: lines 10 to 13 and line 22's 1099-R part. */
function documentAmounts(inputs: ResolverInputs) {
  const interest = boxes(inputs, "investment_income", isInterestFactKey);
  const dividends = boxes(inputs, "investment_income", isDividendFactKey);
  const retirement = boxes(inputs, "retirement", isRetirementDistributionFactKey);
  return {
    interestIncome: sumOrBlank(...interest.map((form) => form.box1)),
    federalInterestIncome: sumOrBlank(...interest.flatMap((form) => [form.box1, form.box3])),
    dividendIncome: sumOrBlank(...dividends.map((form) => form.box1a)),
    capitalGainDistributions: sumOrBlank(...dividends.map((form) => form.box2a)),
    pensionGross: sumOrBlank(...retirement.map((form) => form.box1)),
    retirementCaWithholding: sumOrBlank(
      ...retirement.filter((form) => californiaOrUnstated(form.box15)).map((form) => form.box14),
    ),
  };
}

function rentersRecord(inputs: ResolverInputs): CaRentersCreditFactValue | undefined {
  const record = inputs.factByKey.get(CA_RENTERS_CREDIT_KEY);
  return typeof record === "object" && record !== null
    ? (record as CaRentersCreditFactValue)
    : undefined;
}

/* Line 6's stated answers, the same ones every form reads; the spouse's on a joint return. */
const claimable = (inputs: ResolverInputs) =>
  statedClaimable(inputs, filingStatusOf(inputs) === "married_filing_jointly");

function ca2EZInputs(inputs: ResolverInputs): Ca2EZInputs {
  const amounts = documentAmounts(inputs);
  const qualification = factQualification(inputs, amounts.retirementCaWithholding);
  return {
    ...amounts,
    useTaxLookupTable: boolean(inputs, CA_RETURN_AMOUNT_KEYS.useTaxLookupTable),
    claimableTaxpayer: claimable(inputs).taxpayer,
    claimableSpouse: claimable(inputs).spouse,
    rentersRecord: rentersRecord(inputs),
    contributions: Object.fromEntries(
      CA_CONTRIBUTION_CODES.map((code) => [
        code,
        caContributionAmount(inputs.factByKey, code),
      ]).filter(([, amount]) => amount !== undefined),
    ),
    depositAccount1: refundAccountOf(caRefundDepositAccount(inputs.factByKey, 1)),
    depositAccount2: refundAccountOf(caRefundDepositAccount(inputs.factByKey, 2)),
    elections: elections(inputs),
    header: headerAnswers(inputs),
    preparer: preparerOf(inputs),
    notQualified: qualification.reasons,
    qualificationWaits: qualification.waits,
  };
}

/* The answers the form reads, each asked while it is missing. */
function requiredAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const header = headerAnswers(inputs);
  const residence = residenceInputsFromResolver(inputs, header);
  const useTaxLookupTable = boolean(inputs, CA_RETURN_AMOUNT_KEYS.useTaxLookupTable) === true;
  const useTax = inputs.factByKey.get("use_tax.owed_amount");
  const claimed = claimable(inputs);
  return {
    [CA_RESIDENCY_DECISION_KEY]: inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY),
    ...(asksCounty(residence)
      ? { "identity.address.county": text(inputs, "identity.address.county") }
      : {}),
    ...(completesResidenceSection(residence)
      ? {
          "decisions.scope.mailing_same_as_principal_residence": inputs.decisionByKey.get(
            "decisions.scope.mailing_same_as_principal_residence",
          ),
        }
      : {}),
    // Line 7: 65 or older by December 31 adds the senior exemption.
    "identity.dob": text(inputs, "identity.dob"),
    ...(joint ? { [SPOUSE_KEYS.dob]: text(inputs, SPOUSE_KEYS.dob) } : {}),
    ...(status === "qualifying_surviving_spouse"
      ? { [SPOUSE_KEYS.yearOfDeath]: text(inputs, SPOUSE_KEYS.yearOfDeath) }
      : {}),
    // Line 6: asked of every filer; any form's answer counts (claimable/claimableAsDependent.ts).
    [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer]: claimed.taxpayer,
    ...(joint ? { [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: claimed.spouse } : {}),
    // Line 19: the qualification record, asked again while an answer it reaches is missing.
    [CA_RENTERS_CREDIT_KEY]: rentersRecordComplete(
      rentersRecord(inputs),
      joint,
      claimed.taxpayer === true || (joint && claimed.spouse === true),
    )
      ? true
      : undefined,
    // Line 26: "Do not leave blank", and the reason box when it is zero; optional with the lookup table.
    ...(useTaxLookupTable
      ? {}
      : {
          "use_tax.owed_amount": useTax,
          ...(typeof useTax === "number" && useTax > 0
            ? {}
            : {
                "decisions.scope.use_tax_zero_reason": inputs.decisionByKey.get(
                  "decisions.scope.use_tax_zero_reason",
                ),
              }),
        }),
    // Line 27: the full-year coverage box.
    "health_coverage.full_year_mec": inputs.factByKey.get("health_coverage.full_year_mec"),
    // An HSA's earnings above 0 rule the form out (qualification.ts); 0 is an answer.
    ...hsaEarningsAnswers(inputs),
    // The residence block and the line 5 entry space, when the return reaches them.
    ...askedHeaderAnswers(inputs, header),
  };
}

/*
 * Form 540 2EZ files on its decision (mustFile.ts). The lines read the
 * documents' amounts and the answers below; Form 540's resolver gives the W-2
 * sums and the use tax, Schedule 8812's the dependents, FTB 3514's the credits.
 */
export function resolve540TwoEZInfo(inputs: ResolverInputs): Form540TwoEZFilingInfo {
  const resolution = form540TwoEZMustFile(inputs);
  const files = resolution.value === true;
  return {
    mustFile: { "form-540-2ez": resolution },
    missingInputs: { "form-540-2ez": files ? missingInputs(requiredAnswers(inputs)) : [] },
    ca2EZ: files ? ca2EZInputs(inputs) : undefined,
  };
}
