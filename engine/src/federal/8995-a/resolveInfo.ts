import { QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY } from "../../facts/index.js";
import { missingInputs, num, type ResolverInputs } from "../../resolverInputs.js";
import {
  farmsWithoutQualifiedItemsAnswer,
  farmsWithoutQualifiedPaymentsAnswer,
  farmsWithoutSection199AgAnswer,
} from "../qbi/farms.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import { qbiIncomeMayExceedThreshold } from "../qbi/incomeBound.js";
import { nolWithoutExcessBusinessLossAnswer } from "../qbi/nolExcessBusinessLoss.js";
import {
  k1sWithoutCarriedQbiAnswer,
  qbiBusinesses,
  rentalsWithUnmodeledQbi,
  rentalsWithoutQbiAnswer,
} from "../qbi/resolveInfo.js";
import { isStatutoryEmployeeRow } from "../qbi/statutoryEmployees.js";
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
  return {
    mustFile: { "form-8995-a": qbiMustFile(inputs, "form-8995-a") },
    // Optional by design: absent means no carryforward (optionalInputs/federal-8995-a.ts).
    reitPtpLossCarryforward: num(inputs, QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY),
    missingInputs: {
      "form-8995-a": [
        ...missingBusinessAnswers(inputs, businesses),
        ...rentalsWithoutQbiAnswer(inputs),
        ...rentalsWithUnmodeledQbi(inputs),
        ...k1sWithoutCarriedQbiAnswer(inputs),
        ...farmsWithoutQualifiedPaymentsAnswer(inputs),
        ...farmsWithoutQualifiedItemsAnswer(inputs),
        ...farmsWithoutSection199AgAnswer(inputs),
        ...nolWithoutExcessBusinessLossAnswer(inputs),
      ],
    },
  };
}

/*
 * Line 1(b) needs the specified-service answer. Lines 4 and 7 (W-2 wages, UBIA)
 * matter only above the threshold (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01),
 * so they are asked only when taxable income before the QBI deduction may be
 * above it (qbiIncomeMayExceedThreshold). A statutory employee's W-2 row is a
 * gap whose answers no fact holds, so nothing is asked for it.
 */
function missingBusinessAnswers(inputs: ResolverInputs, businesses: QbiBusiness[]): string[] {
  const mayBeAbove = qbiIncomeMayExceedThreshold(inputs);
  const answered = (business: QbiBusiness) =>
    business.specifiedService !== undefined &&
    (!mayBeAbove ||
      (business.w2WagesPaid !== undefined && business.qualifiedPropertyUbia !== undefined));
  return missingInputs(
    Object.fromEntries(
      businesses
        .filter((business) => !isStatutoryEmployeeRow(business))
        .map((business) => [business.factKey, answered(business) ? true : undefined]),
    ),
  );
}
