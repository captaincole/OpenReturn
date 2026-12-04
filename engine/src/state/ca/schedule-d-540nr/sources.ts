/*
 * Line 10 is federal Form 1040 line 7a, so it holds every amount that reaches
 * federal Schedule D. Lines 1 to 3 carry the sales (with their California
 * basis), a Form 4797 section 1231 gain, the California Schedule K-1 gains and
 * the capital gain distributions. An
 * amount from any other form is in line 10 and not in line 11, so lines 12a and
 * 12b would move it to Schedule CA (540NR) as a California difference. Each
 * such amount is a gap here: the engine has no California amount for it on a
 * Form 540NR return. Never a silent 0. A qualified opportunity fund needs no
 * entry: a fact Form 8997 cannot read is federal Schedule D's gap, so line 10
 * is blank behind it, and an inclusion is a line 1 row (resolveInfo.ts).
 */

import { form6781AmountFactKeys } from "../../../facts/index.js";
import { resolve4684Info } from "../../../federal/4684/resolveInfo.js";
import { form6252TotalsOf } from "../../../federal/6252/resolveInfo.js";
import { form8621Feeds } from "../../../federal/8621/totals.js";
import { resolve8814Info } from "../../../federal/8814/resolveInfo.js";
import { sendsToScheduleD } from "../../../federal/8824/receivers.js";
import { resolve8824Info } from "../../../federal/8824/resolveInfo.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

/* Each other form that sends federal Schedule D an amount, and why line 1 has no California amount for it. */
const OTHER_SOURCES: ReadonlyArray<[sends: (inputs: ResolverInputs) => boolean, gap: string]> = [
  [
    (inputs) => form6781AmountFactKeys(inputs.facts).length > 0,
    "Form 6781 sends federal Schedule D a section 1256 or straddle gain or loss; the engine has no California amount for it on line 1.",
  ],
  [
    (inputs) => sendsToScheduleD(resolve8824Info(inputs).form8824Totals),
    "Form 8824 sends federal Schedule D a like-kind exchange gain or loss; the engine has no California amount for it on line 1.",
  ],
  [
    (inputs) => form8621Feeds(inputs).scheduleDFallback.value,
    "Form 8621 sends federal Schedule D a QEF net capital gain; the engine has no California amount for it on line 1.",
  ],
  [
    (inputs) => {
      const totals = resolve8814Info(inputs).form8814Totals;
      return totals !== undefined && (totals.kind !== "figured" || totals.line10 > 0);
    },
    "Form 8814 adds a child's capital gain distributions to federal Schedule D line 13; California's amount (FTB 3803) is figured for Form 540 only.",
  ],
  [
    (inputs) => resolve4684Info(inputs).mustFile?.["form-4684"]?.value === true,
    "Form 4684 files; the engine has no Schedule D amount from it on either return.",
  ],
  [
    (inputs) => {
      const totals = form6252TotalsOf(inputs);
      return totals?.scheduleDLine4 !== undefined || totals?.scheduleDLine11 !== undefined;
    },
    "A Form 6252 capital asset sale sends federal Schedule D a gain. Line 1 takes its California amount from FTB 3805E line 26 or 37 (ca-3805e-inst-2025::sec::line-26-and-line-37::b01), which the engine figures for Form 540 only.",
  ],
];

/*
 * The first gap of an amount line 1 cannot carry. A Schedule K-1's gain is
 * line 2's: the California Schedule K-1 amount (resolveInfo.ts).
 */
export function federalSourcesNotCarried(inputs: ResolverInputs): string | undefined {
  return OTHER_SOURCES.find(([sends]) => sends(inputs))?.[1];
}
