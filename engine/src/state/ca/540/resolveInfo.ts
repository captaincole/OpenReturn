/*
 * Form 540's shared resolver: who files, the answers every Form 540 asks, and
 * the withholding and payments of lines 71 and 72. answers.ts adds the rest
 * of the form's answers (resolve540ReturnInfo, the form's resolver in spec.ts).
 */

import { CA_PAYMENT_KEYS, SPOUSE_KEYS } from "../../../facts/index.js";
import { sumOrBlank, type Money } from "../../../money.js";
import {
  californiaFilingStatusOf,
  factsInCategory,
  hasW2,
  missingInputs,
  num,
  sumCaSdi,
  sumW2Box,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { form540MustFile } from "../540nr/mustFile.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import { californiaW2Withholding, californiaWithholdingOtherForms } from "./withholding.js";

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
