import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Unsupported } from "../../types.js";
import { schedulePTotals } from "./copies.js";
import type { Form5471SchedulePFilingInfo } from "./filingInfo.js";

/*
 * Who files: "A separate Schedule P must be completed by each Category 1a, 1b,
 * 4, 5a, or 5b filer" (irs-5471-inst-2025::sec::schedule-p::b01), with each
 * Form 5471 the filer files (federal/5471/corporations.ts). The explicit
 * decision still wins. The form lists the Schedule P fact of each corporation
 * whose answers are missing.
 */
export function resolve5471SchedulePInfo(inputs: ResolverInputs): Form5471SchedulePFilingInfo {
  const totals = schedulePTotals(inputs);
  const corporations = totals?.corporations ?? [];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_p",
    fallbacks: [
      {
        rule: `fallback: ${corporations.length} Form 5471 copy(ies) of a Category 1a, 1b, 4, 5a or 5b filer`,
        value: corporations.length > 0,
        triggeredByFactKeys: corporations.map((each) => each.factKey),
      },
    ],
  });
  const waiting = corporations.filter((each) => each.waits).map((each) => each.factKey);
  return {
    mustFile: { "form-5471-schedule-p": resolution },
    missingInputs: { "form-5471-schedule-p": resolution.value === true ? waiting : [] },
    form5471ScheduleP: totals,
  };
}

/*
 * The link to Form 5471 Schedule I line 6 (federal/5471 QUESTIONS.md, "Links
 * to join"): the section 986(c) gain (above 0) or loss (below 0) on the
 * corporation's distributions of PTEP, in whole dollars, from its Schedules P.
 * Undefined when the corporation files no Schedule P, distributed no PTEP, or
 * an answer is missing.
 */
export function schedulePExchangeGainOf(
  info: Form5471SchedulePFilingInfo,
  slug: string,
): number | Unsupported | undefined {
  return info.form5471ScheduleP?.corporations.find((each) => each.slug === slug)?.exchangeGain;
}
