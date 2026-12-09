/*
 * The resolver's part for the sales: the Part II rows of the 28% Rate Gain
 * Worksheet, and the stated
 * collectibles part of the other forms' amounts (its line 3). Also the
 * must-file fallback of a Form 8824 exchange.
 */

import { COLLECTIBLES_GAIN_OTHER_FORMS_KEY } from "../../facts/index.js";
import { filingStatusOf, num, type ResolverInputs } from "../../resolverInputs.js";
import { sendsToScheduleD } from "../8824/receivers.js";
import { resolve8824Info } from "../8824/resolveInfo.js";
import { resolve8997Info } from "../8997/resolveInfo.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import { saleDocuments } from "./saleDocuments.js";
import { salesRate28 } from "./sales.js";

export function scheduleDSalesInfo(
  inputs: ResolverInputs,
): Pick<
  ScheduleDFilingInfo,
  "salesRate28" | "collectiblesGainOtherForms" | "scheduleDSaleDocuments"
> {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  return {
    salesRate28: salesRate28(inputs.trades.boxed),
    collectiblesGainOtherForms: num(inputs, COLLECTIBLES_GAIN_OTHER_FORMS_KEY),
    scheduleDSaleDocuments: saleDocuments(inputs.facts, joint),
  };
}

/*
 * The question above Part I: "Did you dispose of any investment(s) in a
 * qualified opportunity fund during the tax year?" (irs-1040sd-face-2025::sec::face-header).
 * Form 8997's facts answer it, or its must-file decision set to false (no
 * investment held: No; 8997/resolveInfo.ts). With neither, Schedule D asks
 * for that decision.
 */
export const QOF_QUESTION_KEY = "decisions.scope.must_file_8997";

export function scheduleDMissingInputs(inputs: ResolverInputs, files: boolean): string[] {
  const qof = resolve8997Info(inputs);
  const unanswered = qof.qofDisposal === undefined && qof.form8997Gap === undefined;
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  // The shareholder's answer for a liquidation or nondividend distribution (saleDocuments.ts).
  const liquidations = files ? saleDocuments(inputs.facts, joint).waitingFor : [];
  return [...(files && unanswered ? [QOF_QUESTION_KEY] : []), ...liquidations];
}

/*
 * A Form 8824 gain or (loss) goes on line 4 or 11 (the Schedule D lines;
 * irs-8824-inst-2025::sec::line-22::b01, line-36::b01).
 */
export function form8824Fallback(inputs: ResolverInputs) {
  const totals = resolve8824Info(inputs).form8824Totals;
  const sends = sendsToScheduleD(totals);
  return {
    rule: "fallback: a Form 8824 gain or (loss) (lines 4 and 11)",
    value: sends,
    triggeredByFactKeys: sends ? (totals?.fileKeys ?? []) : [],
  };
}
