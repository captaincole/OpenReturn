/*
 * Qualified opportunity fund gains on Schedule D (540). "California does not
 * conform to the deferral and exclusion of capital gains reinvested or invested
 * in qualified opportunity zone funds ... Enter the entire gain amount in
 * column (e). If, for California purposes, gains from investment in qualified
 * opportunity zone property had been included in income during previous taxable
 * years, do not include the gain in the current year income"
 * (ca-540-sched-d-inst-2025::sec::line-1::b05; ca-rtc-2025::sec::s18036::e).
 *
 * - A deferral (Form 8949 code Z) changes nothing on line 1: the sale's row
 *   already has its whole gain, and only line 10 is lower.
 * - An inclusion (code Y) is in line 10. Line 1 takes it only when California
 *   did not tax the gain when it was realized (californiaTaxedGain false: the
 *   taxpayer was not a California resident then). The answer is asked of each
 *   investment with an included gain.
 * Section 1231 gains (code B) go through Form 4797 and Schedule D-1.
 */

import { getQofInvestmentFacts } from "../../../facts/index.js";
import { form8997Lines } from "../../../federal/8997/lines.js";
import { sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import type { Line1Row } from "./lines.js";

export interface QofRows {
  rows: Line1Row[];
  /* The investment facts that do not answer californiaTaxedGain yet. */
  waitingKeys: string[];
}

/* Line 1's rows for the deferred gains included this year that California has not taxed. */
export function qofInclusionRows(inputs: ResolverInputs): QofRows {
  const rows: Line1Row[] = [];
  const waitingKeys: string[] = [];
  for (const investment of getQofInvestmentFacts(inputs.facts)) {
    if (investment.value.specialGainCode === "B") continue;
    const { included } = form8997Lines([investment]).form8949;
    const gain = sum(included.shortTerm, included.longTerm);
    if (gain <= 0) continue;
    const taxed = investment.value.californiaTaxedGain;
    if (taxed === undefined) waitingKeys.push(investment.key);
    if (taxed !== false) continue;
    rows.push({
      description: `QOF deferred gain included, ${investment.value.description}`,
      salesPrice: undefined,
      basis: undefined,
      loss: undefined,
      gain,
      gap: undefined,
      waits: false,
    });
  }
  return { rows, waitingKeys };
}
