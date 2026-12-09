/*
 * Schedule D's own must-file fallbacks, for the documents that file it with no
 * sale of the return's own (filingInfoResolvers.ts adds them to the list).
 */

import { isDividendFactKey, type DividendFactValue } from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { saleDocuments } from "./saleDocuments.js";

/* Each Form 1099-DIV fact of the return (one per account), in dollars. */
export function dividendForms(inputs: ResolverInputs) {
  return inputs.facts
    .filter((row) => row.category === "investment_income" && isDividendFactKey(row.key))
    .map((row) => ({ key: row.key, boxes: (row.value ?? {}) as DividendFactValue }));
}

/*
 * A Form 1099-DIV with an amount in box 2b or box 2d. Form 1040 line 7a's
 * Exception 1 skips Schedule D only when "None of the Form(s) 1099-DIV ...
 * have an amount in box 2b (unrecaptured section 1250 gain), box 2c (section
 * 1202 gain), or box 2d (collectibles (28%) gain)"
 * (irs-1040-inst-2025::sec::line-7a::b01); Schedule D then takes them on the
 * worksheets of lines 18 and 19
 * (irs-1040sd-inst-2025::sec::capital-gain-distributions::b01). The fact has no
 * box 2c.
 */
function rateGainDistributionsFallback(inputs: ResolverInputs) {
  const keys = dividendForms(inputs)
    .filter(({ boxes }) => (boxes.box2b ?? 0) > 0 || (boxes.box2d ?? 0) > 0)
    .map(({ key }) => key);
  return {
    rule: "fallback: a Form 1099-DIV with an amount in box 2b or box 2d (lines 18 and 19)",
    value: keys.length > 0,
    triggeredByFactKeys: keys,
  };
}

/*
 * A Form 1099-DIV liquidation or nondividend distribution that waits for the shareholder's
 * answer (its rows, once answered, file the schedule as sales), and a Form
 * 1099-S that no sale reports (saleDocuments.ts).
 */
function saleDocumentsFallback(inputs: ResolverInputs) {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const documents = saleDocuments(inputs.facts, joint);
  const keys = [
    ...documents.waitingForms,
    ...documents.unreportedForms1099S,
    ...documents.newMarketsDispositions,
  ];
  return {
    rule: "fallback: a Form 1099-DIV liquidation distribution (boxes 9 and 10), a nondividend distribution (box 3), a Form 1099-S with no sale, or a Form 8874 investment disposed of in 2025",
    value: keys.length > 0,
    triggeredByFactKeys: keys,
  };
}

export function scheduleDDocumentFallbacks(inputs: ResolverInputs) {
  return [rateGainDistributionsFallback(inputs), saleDocumentsFallback(inputs)];
}
