/*
 * What Form 4684 Section B sends to other forms of an individual's return:
 * - Form 4797 line 3: line 39, the net long-term gain (the form's line 39 text);
 * - Form 4797 line 14: lines 31 and 38a, or Schedule 1 line 4 with its "4684"
 *   box when Form 4797 is not otherwise required (line-31::b01, line-38a::b01);
 * - Schedule A line 16: lines 32 and 38b, income-producing property (the
 *   form's text on both lines);
 * - Form 4797 line 18a reads line 35 column (b)(ii) (irs-4797-inst-2025::sec::line-18a::b01).
 * Each amount is undefined with no Section B; `gap` and `waits` hold every one.
 */

import { sumOrBlank } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form4684FilingInfo } from "./filingInfo.js";
import { sectionATotals } from "./lines.js";
import type { SectionBTotals } from "./partII.js";
import { resolve4684Info } from "./resolveInfo.js";

export interface SectionBSends {
  /* Form 4797 line 3: line 39 when it is more than 0. */
  form4797Line3: number | undefined;
  /* Form 4797 line 14, or Schedule 1 line 4: lines 31 and 38a combined. */
  ordinary: number | undefined;
  /* Schedule A line 16: lines 32 and 38b. */
  incomeProducingLoss: number | undefined;
  /* Line 35 column (b)(ii), for Form 4797 line 18a. */
  line35IncomeProducing: number | undefined;
  gap: string | undefined;
  waits: boolean;
}

export function sectionBSends(totals: SectionBTotals | undefined): SectionBSends | undefined {
  if (totals === undefined) return undefined;
  const lines = totals.partII;
  const line39 = lines?.line39;
  return {
    form4797Line3: line39 !== undefined && line39 > 0 ? line39 : undefined,
    ordinary: lines && sumOrBlank(lines.line31, lines.line38a),
    incomeProducingLoss: lines && sumOrBlank(lines.line32, lines.line38b),
    line35IncomeProducing: lines?.line35.incomeProducingLoss,
    gap: totals.gap,
    waits: totals.waits,
  };
}

/* Form 4684's Section B sends, read from the return's filing info. */
export const sectionBSendsOf = (info: Pick<Form4684FilingInfo, "form4684SectionB">) =>
  sectionBSends(info.form4684SectionB);

/*
 * Schedule 1 line 4 with its "4684" box, when Form 4797 does not file: lines 31
 * and 38a (line-31::b01, line-38a::b01). Undefined with no amount for it, or
 * while Part II waits (`waits`); the gap of Section B otherwise.
 */
export function scheduleOneLine4FromForm4684(info: Pick<Form4684FilingInfo, "form4684SectionB">): {
  amount: number | Unsupported | undefined;
  waits: boolean;
} {
  const sends = sectionBSendsOf(info);
  if (sends === undefined) return { amount: undefined, waits: false };
  if (sends.gap) return { amount: unsupported(sends.gap), waits: false };
  return { amount: sends.ordinary, waits: sends.waits };
}

/*
 * Schedule A line 16, income-producing property: Form 4684 lines 32 and 38b
 * (the form's text on both lines), and Form 4797 line 18a, "Identify it as from
 * 'Form 4797, line 18a'" (irs-4797-inst-2025::sec::line-18a::b01).
 */
export function scheduleALine16FromForm4684(
  info: Pick<Form4684FilingInfo, "form4684SectionB">,
  form4797Line18a: number | undefined,
): { form4684: number | undefined; form4797: number | undefined; waits: boolean } {
  const sends = sectionBSendsOf(info);
  return {
    form4684: sends?.incomeProducingLoss,
    form4797: form4797Line18a,
    waits: sends?.waits === true && sends.gap === undefined,
  };
}

/*
 * Schedule D files for line 15's net gain: its parts go on lines 4 and 11
 * (irs-4684-inst-2025::sec::line-15::b01). While a holding period waits the
 * gain is already known, so the schedule files.
 */
export function form4684ScheduleDFallback(inputs: ResolverInputs) {
  const info = resolve4684Info(inputs);
  const gains = info.form4684CapitalGains;
  const sends =
    gains !== undefined &&
    (gains.gap !== undefined ||
      gains.shortTerm !== undefined ||
      gains.longTerm !== undefined ||
      (gains.waits && (sectionATotals(events(info))?.line15 ?? 0) > 0));
  return {
    rule: "fallback: a Form 4684 line 15 net casualty or theft gain (lines 4 and 11)",
    value: sends,
    triggeredByFactKeys: sends ? (info.casualtyEvents ?? []).map((fact) => fact.factKey) : [],
  };
}

const events = (info: Form4684FilingInfo) => (info.casualtyEvents ?? []).map((fact) => fact.event);

/*
 * Form 4797 is required by line 39's gain alone: line 3 has no other place (the
 * form's line 39 text). While Part II waits it is not known yet: the missing
 * answer is listed on Form 4684.
 */
export function sectionBNeedsForm4797(totals: SectionBTotals | undefined): boolean {
  return sectionBSends(totals)?.form4797Line3 !== undefined;
}
