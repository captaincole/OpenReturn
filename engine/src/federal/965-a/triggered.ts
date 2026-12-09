/*
 * A 2025 triggering event under section 965(i): a deferred S corporation net
 * 965 tax liability becomes payable. "If you had a triggering event under
 * section 965(i) during the year and did not enter into a transfer agreement,
 * check box 3 and enter the amount of the triggered deferred net 965 tax
 * liability and enter “965INC” on the line next to that box"
 * (irs-1040-inst-2025::sec::single-1::b02). The statute: the liability "shall
 * be assessed on the return of tax as an addition to tax in the shareholder's
 * taxable year which includes such triggering event" (usc-26-2025::sec::s965::i-1).
 * With an installment election, "report the deferred amount on line 13d. Enter
 * the amount of net 965 tax liability remaining to be paid in future years"
 * (irs-1040-inst-2025::sec::line-13d::b01).
 *
 * A transfer by agreement is not a triggering event: Part IV reports it in
 * column (g), not (f) (irs-965a-inst-2025::sec::part-iv-annual-report-of-deferred::b04).
 * The triggered amount is reported twice on Form 965-A: Part IV column (f) as
 * a negative number, "transferred to column (f) on one of lines 5 through 8 in
 * Part I as a positive number" (::part-iv-annual-report-of-deferred::b03).
 * When the two totals differ, both amounts are gaps.
 */

import type {
  Section965DeferredValue,
  Section965Fact,
  Section965OtherLiabilityValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { accelerationFor, otherLine, type Section965DeathContext } from "./liabilityLines.js";
import { REPORTING_YEAR, scheduledPayment } from "./lines.js";

/* Each amount: a number, undefined while a line waits for an answer, or a string that is the gap. */
export interface Section965Triggered {
  /* Form 1040 line 16, "965INC": Part I column (f) of every line triggered in 2025. */
  tax: number | string | undefined;
  /* Schedule 3 line 13d: eligible less the required Year 1 installment of each elected line. */
  deferred: number | string | undefined;
}

export const PART_IV_DIFFERS =
  "Form 965-A Part IV column (f) and the Part I lines triggered in 2025 do not show the same amount; the instructions move the Part IV amount to Part I column (f) (irs-965a-inst-2025::sec::part-iv-annual-report-of-deferred::b03). State both the same.";

const triggeredThisYear = (value: Section965OtherLiabilityValue) =>
  value.kind === "triggered" && value.year === REPORTING_YEAR;

/* The 2025 triggered amounts of the facts; undefined when there are none. */
export function section965Triggered(
  others: ReadonlyArray<Section965Fact<Section965OtherLiabilityValue>>,
  deferred: ReadonlyArray<Section965Fact<Section965DeferredValue>>,
  death?: Section965DeathContext,
): Section965Triggered | undefined {
  const values = others.map((fact) => fact.value).filter(triggeredThisYear);
  const partIV = sum(...deferred.map((fact) => roundDollars(fact.value.triggeredThisYear)));
  if (values.length === 0 && partIV === 0) return undefined;
  const lines = values.map((value) => otherLine(value, death));
  if (lines.some((line) => line === undefined)) return { tax: undefined, deferred: undefined };
  const tax = sum(...lines.map((line) => line?.partI.eligible));
  if (tax !== partIV) return { tax: PART_IV_DIFFERS, deferred: PART_IV_DIFFERS };
  const gap = lines.find((line) => line?.gap !== undefined)?.gap;
  if (gap !== undefined) return { tax, deferred: gap };
  /*
   * IRC § 965(i)(4)(C): the Year 1 installment (8%, or 100% if accelerated by
   * death) is due with the triggering-year return and cannot be deferred on
   * Schedule 3 line 13d via paidThisYear: 0, nor can Part I column (j)
   * transfersAndAdjustments inflate line 13d above Form 1040 line 16 "965INC".
   */
  let totalDeferred = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.partI.election !== true) continue;
    const eligible = line.partI.eligible ?? 0;
    const scheduledYear1 = scheduledPayment({
      basis: "original",
      election: true,
      liability: eligible,
      paidBefore: [],
      year: 1,
      accelerated: accelerationFor(values[i]!.owner, death),
    });
    if (typeof scheduledYear1 === "string") return { tax, deferred: scheduledYear1 };
    totalDeferred += atLeast(0, eligible - (scheduledYear1 ?? 0));
  }
  return { tax, deferred: totalDeferred };
}
