/*
 * Form 8949's resolver: who files, the answers each trade still needs, and the
 * trades by Part and by box, with the copies the boxes take.
 */

import {
  reportableSalesFallbacks,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { planForm8949Copies, totalsByBox } from "./copyPlan.js";
import type { Form8949FilingInfo } from "./filingInfo.js";

export function resolve8949Info(inputs: ResolverInputs): Form8949FilingInfo {
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8949",
    fallbacks: reportableSalesFallbacks(inputs),
  });
  return {
    mustFile: { "form-8949": resolution },
    /*
     * Column (a) needs the number of shares, column (e) the basis, and the Part
     * the term: a trade with none asks for it (partitionTrades.ts).
     */
    missingInputs: {
      "form-8949": [
        ...inputs.trades.missingQuantityKeys,
        ...inputs.trades.missingTermKeys,
        ...inputs.trades.missingBasisKeys,
      ],
    },
    shortTermTrades: inputs.trades.short,
    longTermTrades: inputs.trades.long,
    form8949Copies: planForm8949Copies(inputs.trades.boxed),
    form8949BoxTotals: totalsByBox(inputs.trades.boxed),
  };
}
