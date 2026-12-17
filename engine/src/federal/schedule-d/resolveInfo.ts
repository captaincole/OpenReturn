/*
 * Schedule D's resolver: who files, the answers it asks for, and the amounts
 * its lines read from documents, carryovers and pass-through entities.
 */

import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  form6781AmountFactKeys,
  isDividendFactKey,
  readBusinessPropertySaleFacts,
} from "../../facts/index.js";
import type { Money } from "../../money.js";
import {
  num,
  reportableSalesFallbacks,
  resolveMustFile,
  sumInvestmentBox,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { form4684ScheduleDFallback } from "../4684/receivers.js";
import { resolve4797Info } from "../4797/resolveInfo.js";
import { form6252TotalsOf } from "../6252/resolveInfo.js";
import { form8621Feeds } from "../8621/totals.js";
import { k1KeysWithRoute, receivedOnReturnAt, routedOnReturn } from "../passThrough/receipts.js";
import type { Route } from "../passThrough/routing.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import { scheduleDDocumentFallbacks } from "./mustFile.js";
import { form8824Fallback, scheduleDMissingInputs, scheduleDSalesInfo } from "./salesInfo.js";

/*
 * Also fires for a Form 1099-DIV box 2b, 2d, 9 or 10 and a Form 1099-S with no
 * sale (federal/schedule-d/mustFile.ts), for a capital loss
 * carried over from last year: Schedule D lines 6 and 14 take it
 * (irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02),
 * and for a section 1256 contract or a straddle: Form 6781 lines 8, 9, 11a to
 * 13b go on lines 4 and 11 (irs-6781-form-2025::sec::line-8::b01, line-9::b01,
 * line-11a::b01, line-13b::b01).
 */
export function resolveScheduleDInfo(inputs: ResolverInputs): ScheduleDFilingInfo {
  const carryoverKeys = Object.values(CAPITAL_LOSS_CARRYOVER_KEYS).filter(
    (key) => (num(inputs, key) ?? 0) > 0,
  );
  const section1256Keys = form6781AmountFactKeys(inputs.facts);
  // irs-1041k1-inst-2025::sec::boxes-3-and-4a-net-short-term-and-net::b01: lines 5 and 12.
  const k1Keys = [...new Set(SCHEDULE_D_ROUTES.flatMap((route) => k1KeysWithRoute(inputs, route)))];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_d",
    fallbacks: [
      ...reportableSalesFallbacks(inputs),
      {
        rule: "fallback: a capital loss carryover from last year",
        value: carryoverKeys.length > 0,
        triggeredByFactKeys: carryoverKeys,
      },
      {
        rule: "fallback: a section 1256 contract or a straddle (Form 6781 Parts I and II)",
        value: section1256Keys.length > 0,
        triggeredByFactKeys: section1256Keys,
      },
      {
        rule: "fallback: a Schedule K-1 capital gain or loss (lines 5 and 12)",
        value: k1Keys.length > 0,
        triggeredByFactKeys: k1Keys,
      },
      form8621Feeds(inputs).scheduleDFallback,
      form4797Fallback(inputs),
      form6252Fallback(inputs),
      form8824Fallback(inputs),
      form4684ScheduleDFallback(inputs),
      ...scheduleDDocumentFallbacks(inputs),
    ],
  });
  const routed = routedOnReturn(inputs);
  const positive = (value?: number) => ((value ?? 0) > 0 ? (value as Money) : undefined);
  return {
    mustFile: { "schedule-d": resolution },
    missingInputs: { "schedule-d": scheduleDMissingInputs(inputs, resolution.value === true) },
    capitalGainDistributions: positive(sumInvestmentBox(inputs, "box2a", isDividendFactKey)),
    shortTermLossCarryover: positive(num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm)),
    longTermLossCarryover: positive(num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm)),
    // A foreign partnership's gains wait while a Form 1099-B may repeat them (passThrough/foreign1099Overlap.ts).
    passThroughShortTermGain: receivedOnReturnAt(inputs, routed, "schedule_d_line_5"),
    passThroughLongTermGain: receivedOnReturnAt(inputs, routed, "schedule_d_line_12"),
    passThrough28RateGain: receivedOnReturnAt(inputs, routed, "schedule_d_line_18"),
    passThroughUnrecaptured1250Gain: receivedOnReturnAt(inputs, routed, "schedule_d_line_19"),
    dividendUnrecaptured1250Gain: positive(sumInvestmentBox(inputs, "box2b", isDividendFactKey)),
    dividendCollectiblesGain: positive(sumInvestmentBox(inputs, "box2d", isDividendFactKey)),
    ...scheduleDSalesInfo(inputs),
  };
}

/*
 * A Form 4797 section 1231 gain goes to line 11 as a long-term capital gain
 * (irs-4797-inst-2025::sec::line-7::b01, line-9::b01). While the line 8 answer is
 * missing, the gain may still go there.
 */
function form4797Fallback(inputs: ResolverInputs) {
  const form4797 = resolve4797Info(inputs).form4797;
  const sends = (form4797?.scheduleDGain ?? 0) > 0 || form4797?.waitsForLine8 === true;
  return {
    rule: "fallback: a Form 4797 section 1231 gain (line 11)",
    value: sends,
    triggeredByFactKeys: sends
      ? readBusinessPropertySaleFacts(inputs.facts).sales.map((sale) => sale.key)
      : [],
  };
}

/*
 * A Form 6252 gain on a capital asset goes on line 4 or line 11
 * (irs-pub-537-2025::sec::reporting-an-installment-sale::b03).
 */
function form6252Fallback(inputs: ResolverInputs) {
  const forms = form6252TotalsOf(inputs)?.forms ?? [];
  const keys = forms.filter((form) => form.sale.use === "capital_asset").map((form) => form.key);
  return {
    rule: "fallback: a Form 6252 installment sale of a capital asset (line 4 or 11)",
    value: keys.length > 0,
    triggeredByFactKeys: keys,
  };
}

const SCHEDULE_D_ROUTES: Route[] = [
  "schedule_d_line_5",
  "schedule_d_line_12",
  "schedule_d_line_18",
  "schedule_d_line_19",
];
