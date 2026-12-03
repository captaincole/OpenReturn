/*
 * Who files Schedule P (540) on an RDP filing (schedule-rdp/rdpFiling.ts).
 * Every line of the schedule is then a named gap: the couple's return needs
 * the other partner's amounts, which the engine does not hold. The lines
 * cannot say whether AMT is owed, so the schedule files, with its gaps, only
 * when this filing has an entry that can make AMT or limit a credit: an
 * incentive stock option spread, a stated Part I adjustment or AMTI
 * exclusion, an NOL deduction on Schedule CA (Part I line 16), the child and
 * dependent care credit (Section A1), or itemized deductions on this filing's
 * federal return (decisions.itemize_vs_standard, the screen the schedule used
 * before it filed by its lines). The couple's California itemized deductions alone do not file it:
 * Form 540 line 18 is the couple's, and without an adjustment their AMT is
 * as rare as any other return's. Without any of these, the return is as Form
 * 540 figures it.
 */

import type { LineLookup, LinesVerdict } from "../../../filesWhenItsLines.js";
import { numberOrBlank } from "../../../money.js";
import { isRdpFiling } from "../schedule-rdp/rdpFiling.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";

const NOL_LINES = [
  "schedule-ca.2.line.b9b1_subtractions",
  "schedule-ca.2.line.b9b2_subtractions",
  "schedule-ca.2.line.b9b3_subtractions",
];
const CHILD_CARE_CREDIT = "form-3506.0.line.12_child_dependent_care_credit";

const isAbove0 = (value: unknown) => (numberOrBlank(value) ?? 0) > 0;

const valueOf = (lines: LineLookup, fieldId: string) => {
  const result = lines(fieldId);
  return result?.ok ? result.value : undefined;
};

const isGap = (lines: LineLookup, fieldId: string) => {
  const result = lines(fieldId);
  return result !== undefined && !result.ok && result.unsupported === true;
};

/* This filing's entries that can make AMT or limit a credit. */
function hasAmtEntry(lines: LineLookup, info: SchedulePFilingInfo): boolean {
  const stated = Object.values(info.caAmtAdjustments ?? {}).some((amount) => amount !== 0);
  return (
    isAbove0(info.isoExerciseSpread) ||
    info.isoSharesSoldInYear === true ||
    stated ||
    info.caAmtiExclusion !== undefined ||
    NOL_LINES.some((fieldId) => isAbove0(valueOf(lines, fieldId))) ||
    isAbove0(valueOf(lines, CHILD_CARE_CREDIT)) ||
    isGap(lines, CHILD_CARE_CREDIT) ||
    info.itemizesFederally === true
  );
}

/* The verdict on an RDP filing; undefined on every other return. */
export function rdpLinesVerdict(
  lines: LineLookup,
  info: SchedulePFilingInfo,
): LinesVerdict | undefined {
  if (!isRdpFiling(info)) return undefined;
  return hasAmtEntry(lines, info) ? "gap" : "does_not_file";
}
