/*
 * The California resolvers of Form 540 and Schedule CA (540). Moved out of
 * filingInfoResolvers.ts, which re-exports them; each form's spec.ts names its
 * resolver, so the order in which the resolvers run does not change.
 */
import { CA_MISC_DEDUCTION_KEYS, CA_PAYMENT_KEYS, SPOUSE_KEYS } from "./facts/index.js";
import { resolveScheduleAInfo } from "./federal/schedule-a/resolveInfo.js";
import { sumOrBlank, type Money } from "./money.js";
import {
  californiaFilingStatusOf,
  factsInCategory,
  hasW2,
  missingInputs,
  num,
  resolveMustFile,
  sumCaSdi,
  sumW2Box,
  text,
  type ResolverInputs,
} from "./resolverInputs.js";
import { files540TwoEZ } from "./state/ca/540-2ez/mustFile.js";
import type { Form540FilingInfo } from "./state/ca/540/filingInfo.js";
import {
  californiaW2Withholding,
  californiaWithholdingOtherForms,
} from "./state/ca/540/withholding.js";
import { form540MustFile } from "./state/ca/540nr/mustFile.js";
import { resolveActivityAdjustments } from "./state/ca/schedule-ca/activities.js";
import type { ScheduleCaFilingInfo } from "./state/ca/schedule-ca/filingInfo.js";
import { hsaEarningsAnswers, resolveHsaEarnings } from "./state/ca/schedule-ca/hsaEarnings.js";
import { resolveStatedAdjustments } from "./state/ca/schedule-ca/statedAdjustments.js";
import { treatyMissingInputs } from "./state/ca/schedule-ca/treatyAnswers.js";

/*
 * Form 540 line 5: a qualifying surviving spouse/RDP enters the year the spouse
 * died. Form 540 reads the California filing status (facts/kinds/caRdp.ts).
 */
function spouseYearOfDeathInput(inputs: ResolverInputs): Record<string, unknown> {
  if (californiaFilingStatusOf(inputs) !== "qualifying_surviving_spouse") return {};
  return { [SPOUSE_KEYS.yearOfDeath]: text(inputs, SPOUSE_KEYS.yearOfDeath) };
}

/*
 * Form 540 line 9: on a joint return the spouse's age adds a senior exemption.
 * Side 1 prints the spouse's date of birth on a joint or a separate return
 * (ca-540-inst-2025::sec::date-of-birth-dob::b01).
 */
function spouseDobInput(inputs: ResolverInputs): Record<string, unknown> {
  const status = californiaFilingStatusOf(inputs);
  if (status !== "married_filing_jointly" && status !== "married_filing_separately") return {};
  return { [SPOUSE_KEYS.dob]: text(inputs, SPOUSE_KEYS.dob) };
}

/* The spouse answers Form 540 reads: lines 5 and 9 and Side 1. */
const spouseInputs = (inputs: ResolverInputs) => ({
  ...spouseYearOfDeathInput(inputs),
  ...spouseDobInput(inputs),
});

export function resolve540Info(inputs: ResolverInputs): Form540FilingInfo {
  const { decisionByKey, factByKey } = inputs;
  // A return that files Form 540NR does not file Form 540 (state/ca/540nr/mustFile.ts).
  const resolution = form540MustFile(inputs);
  const useTaxOwed = num(inputs, "use_tax.owed_amount");
  const useTaxZeroReason = decisionByKey.get("decisions.scope.use_tax_zero_reason");
  return {
    mustFile: { "form-540": resolution },
    missingInputs: {
      "form-540": missingInputs({
        "identity.address.county": text(inputs, "identity.address.county"),
        // Line 9: 65 or older by December 31 adds the senior exemption.
        "identity.dob": text(inputs, "identity.dob"),
        "health_coverage.full_year_mec": factByKey.get("health_coverage.full_year_mec"),
        "use_tax.owed_amount": useTaxOwed,
        /* Line 91 takes an amount, or the "no use tax owed" reason when there is none. */
        ...(useTaxOwed !== undefined && useTaxOwed > 0
          ? {}
          : { "decisions.scope.use_tax_zero_reason": useTaxZeroReason }),
        "decisions.scope.mailing_same_as_principal_residence": decisionByKey.get(
          "decisions.scope.mailing_same_as_principal_residence",
        ),
        "decisions.refund.refund_full_overpayment_ca": decisionByKey.get(
          "decisions.refund.refund_full_overpayment_ca",
        ),
        ...spouseInputs(inputs),
      }),
    },
    spouseYearOfDeath: text(inputs, SPOUSE_KEYS.yearOfDeath),
    caResidencyStatus: decisionByKey.get("decisions.scope.ca_residency") as string | undefined,
    // No W-2 at all: lines 12 and 71 stay blank, not "0".
    w2StateWages: hasW2(inputs)
      ? (sumW2Box(inputs, "box16") as Form540FilingInfo["w2StateWages"])
      : undefined,
    // Line 71: California's box 17 only, not another state's (withholding.ts).
    w2StateWithholding: hasW2(inputs)
      ? (californiaW2Withholding(inputs) as Form540FilingInfo["w2StateWithholding"])
      : undefined,
    caWithholdingOtherForms: californiaWithholdingOtherForms(inputs),
    w2CaSdiTotal: sumCaSdi(factsInCategory(inputs, "wages")) as Form540FilingInfo["w2CaSdiTotal"],
    useTaxOwed: useTaxOwed as Form540FilingInfo["useTaxOwed"],
    noUseTaxOwed: useTaxZeroReason === "no_use_tax_owed" ? true : undefined,
    useTaxZeroReason: typeof useTaxZeroReason === "string" ? useTaxZeroReason : undefined,
    mailingSameAsResidence: decisionByKey.get(
      "decisions.scope.mailing_same_as_principal_residence",
    ) as boolean | undefined,
    refundFullOverpaymentCA: decisionByKey.get("decisions.refund.refund_full_overpayment_ca") as
      boolean | undefined,
    ...caPayments(inputs),
  };
}

/* Line 72: the California payments the taxpayer states, blank when none is recorded. */
function caPayments(
  inputs: ResolverInputs,
): Pick<Form540FilingInfo, "caEstimatedAndOtherPayments"> {
  return {
    caEstimatedAndOtherPayments: sumOrBlank(
      num(inputs, CA_PAYMENT_KEYS.estimatedTax),
      num(inputs, CA_PAYMENT_KEYS.priorYearOverpaymentApplied),
      num(inputs, CA_PAYMENT_KEYS.extensionPayment),
      // Asked of every K-1 holder: a 0 answer leaves the line blank.
      num(inputs, CA_PAYMENT_KEYS.k1EstimatedTax) || undefined,
    ) as Money | undefined,
  };
}

/*
 * Default: file with Form 540. Set the explicit decision false to opt out.
 * Form 540 2EZ takes no Schedule CA: its income needs no California adjustment
 * (ca-540-2ez-booklet-2025::sec::check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b02).
 */
export function resolveScheduleCaInfo(inputs: ResolverInputs): ScheduleCaFilingInfo {
  const files540 =
    inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true && !files540TwoEZ(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_ca",
    fallbacks: [
      {
        rule: "fallback: must_file_ca_540 = true",
        value: files540,
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
    ],
  });
  const caInvestmentFees = num(inputs, CA_MISC_DEDUCTION_KEYS.investmentFees);
  // Part II waits with the increased standard deduction, so line 21 asks nothing then.
  const { mustFile, increasedStandardDeduction: raised } = resolveScheduleAInfo(inputs);
  const itemizes = mustFile?.["schedule-a"]?.value === true && raised === false;
  const { activityMissingInputs, ...activities } = resolveActivityAdjustments(inputs);
  return {
    mustFile: { "schedule-ca": resolution },
    /* A California itemizer states the fees once (Part II line 21); 0 is an answer. */
    missingInputs: {
      "schedule-ca": [
        ...(files540 && itemizes
          ? missingInputs({ [CA_MISC_DEDUCTION_KEYS.investmentFees]: caInvestmentFees })
          : []),
        ...activityMissingInputs,
        // A treaty exemption on Schedule 1 line 8z: does California exempt it too (line 8z column C)?
        ...(files540 ? treatyMissingInputs(inputs) : []),
        // Lines 2b and 3b column C: each HSA's interest and dividends; 0 is an answer.
        ...(files540 ? missingInputs(hsaEarningsAnswers(inputs)) : []),
      ],
    },
    caInvestmentFees,
    ...activities,
    // The columns B and C the taxpayer states (schedule-ca/statedAdjustments.ts).
    ...resolveStatedAdjustments(inputs),
    ...resolveHsaEarnings(inputs),
  };
}
