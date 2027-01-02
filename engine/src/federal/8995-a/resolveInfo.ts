import { QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY } from "../../facts/index.js";
import type { MustFileResolution } from "../../filingInfo.js";
import { missingInputs, num, type ResolverInputs } from "../../resolverInputs.js";
import {
  farmsWithoutQualifiedItemsAnswer,
  farmsWithoutQualifiedPaymentsAnswer,
  farmsWithoutSection199AgAnswer,
} from "../qbi/farms.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import { missingHealthPlanOwners } from "../qbi/healthInsurance.js";
import { qbiIncomeMayExceedThreshold } from "../qbi/incomeBound.js";
import { nolWithoutExcessBusinessLossAnswer } from "../qbi/nolExcessBusinessLoss.js";
import {
  k1sWithoutCarriedQbiAnswer,
  qbiBusinesses,
  rentalsWithUnmodeledQbi,
  rentalsWithoutQbiAnswer,
} from "../qbi/resolveInfo.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import type { Form8995AFilingInfo } from "./filingInfo.js";

/*
 * irs-8995a-inst-2025::sec::who-can-take-the-deduction::b01: Form 8995-A files
 * when Form 8995 does not (qbi/whichForm.ts, the rule both QBI forms share). At
 * or below the threshold line 13 takes line 3 unreduced, the Form 8995 result.
 * The QBI slots come from resolveQbiInfo (federal/qbi).
 */
export function resolve8995AInfo(inputs: ResolverInputs): Form8995AFilingInfo {
  const { businesses } = qbiBusinesses(inputs);
  const filing = qbiMustFile(inputs, "form-8995-a");
  return {
    mustFile: { "form-8995-a": filing },
    // Optional by design: absent means no carryforward (optionalInputs/federal-8995-a.ts).
    reitPtpLossCarryforward: num(inputs, QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY),
    missingInputs: {
      "form-8995-a": [
        ...missingDeductionChoice(inputs, filing),
        ...missingBusinessAnswers(inputs, businesses),
        ...rentalsWithoutQbiAnswer(inputs),
        ...rentalsWithUnmodeledQbi(inputs),
        ...k1sWithoutCarriedQbiAnswer(inputs),
        ...missingHealthPlanOwners(inputs),
        ...farmsWithoutQualifiedPaymentsAnswer(inputs),
        ...farmsWithoutQualifiedItemsAnswer(inputs),
        ...farmsWithoutSection199AgAnswer(inputs),
        ...nolWithoutExcessBusinessLossAnswer(inputs),
      ],
    },
  };
}

/*
 * Form 8995 line 11 subtracts Form 1040 line 12e before the threshold test
 * (irs-8995-inst-2025::sec::line-11::b01). Ask only when choosing the standard
 * deduction would switch this return from Form 8995-A to Form 8995.
 */
function missingDeductionChoice(inputs: ResolverInputs, filing: MustFileResolution): string[] {
  const key = "decisions.itemize_vs_standard";
  if (!filing.value || inputs.decisionByKey.get(filing.decisionKey) === true) return [];
  if (inputs.decisionByKey.get(key) !== undefined) return [];
  const decisionByKey = new Map(inputs.decisionByKey).set(key, "standard");
  return qbiMustFile({ ...inputs, decisionByKey }, "form-8995").value ? [key] : [];
}

/*
 * Line 1(b) needs the specified-service answer. Lines 4 and 7 (W-2 wages, UBIA)
 * matter only above the threshold (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01),
 * so they are asked only when taxable income before the QBI deduction may be
 * above it (qbiIncomeMayExceedThreshold).
 */
function missingBusinessAnswers(inputs: ResolverInputs, businesses: QbiBusiness[]): string[] {
  const mayBeAbove = qbiIncomeMayExceedThreshold(inputs);
  const answered = (business: QbiBusiness) =>
    business.specifiedService !== undefined &&
    (!mayBeAbove ||
      (business.w2WagesPaid !== undefined && business.qualifiedPropertyUbia !== undefined));
  return missingInputs(
    Object.fromEntries(
      businesses.map((business) => [business.factKey, answered(business) ? true : undefined]),
    ),
  );
}
