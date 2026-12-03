/*
 * Where Form 8992's inclusion goes on an individual's return. "For an
 * individual shareholder, enter the Part II, line 5, result on line 8o of
 * Schedule 1 (Form 1040)" (irs-8992-inst-2025::sec::part-ii::b01); "Enter on
 * line 8o from your Forms 8992 the sum of any amounts reported on Part II,
 * line 5" (irs-1040-inst-2025::sec::line-8o::b01). Schedule A (Form 8992)
 * sends nothing itself, so the inclusion is counted once.
 *
 * A section 962 election moves the tax on this income to Form 1040 line 16:
 * "do not report that income on line 8n or 8o" (line-8o::b01), so line 8o is
 * blank and the election's tax reads line 5 (federal/section962Tax.ts).
 */

import { atLeast, sum } from "../../money.js";
import type { MustFileFallback, ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { scheduleARowSources } from "../8992-schedule-a/sources.js";
import { hasSection962Election, section962ElectionDecided } from "../section962.js";
import type { Form8992FilingInfo } from "./filingInfo.js";
import { resolve8992Info } from "./resolveInfo.js";

type Info = Pick<Form8992FilingInfo, "mustFile" | "form8992Figures" | "form8992Gap">;

const files8992 = (info: Info) => info.mustFile?.["form-8992"]?.value === true;

/* The GILTI inclusion, Part II line 5: 0 when the form does not file or has no Part II, "waits" while Schedule A waits. */
export function form8992Gilti(info: Info): number | Unsupported | "waits" {
  if (!files8992(info)) return 0;
  if (info.form8992Gap !== undefined) return unsupported(info.form8992Gap);
  if (info.form8992Figures === undefined) return "waits";
  return info.form8992Figures.lines.partII?.line5 ?? 0;
}

/* Schedule 1 line 8o: Form 8992, Part II, line 5; blank when 0, with no Part II, while it waits, or with a section 962 election. */
export function form8992Line8o(info: Info): number | Unsupported | undefined {
  if (hasSection962Election(info)) return undefined;
  const line5 = form8992Gilti(info);
  return line5 === "waits" || line5 === 0 ? undefined : line5;
}

/*
 * Lines 9 and 10 read line 8o: while Form 8992 files and Schedule A waits for
 * an answer, they wait; while it is a gap, they show it. A sum would count the
 * blank line 8o as 0 and give a total that looks complete.
 */
export function form8992Line9Hold(info: Info): Unsupported | "waiting" | undefined {
  if (!files8992(info) || hasSection962Election(info)) return undefined;
  if (info.form8992Gap !== undefined) return unsupported(info.form8992Gap);
  return info.form8992Figures === undefined ? "waiting" : undefined;
}

/* Schedule 1 files for line 8o, while Form 8992 waits, or to show its gap. */
export function form8992ScheduleOneFallback(inputs: ResolverInputs): MustFileFallback {
  const info = resolve8992Info(inputs);
  const line5 = info.form8992Figures?.lines.partII?.line5 ?? 0;
  // With a section 962 election line 8o is blank, so it files no Schedule 1.
  const value =
    files8992(info) &&
    !section962ElectionDecided(inputs) &&
    (line5 > 0 || info.form8992Gap !== undefined || info.form8992Figures === undefined);
  return {
    rule: `fallback: Form 8992, Part II, line 5 $${line5} on line 8o (or a Form 8992 that waits or is a gap)`,
    value,
    triggeredByFactKeys: value
      ? (info.mustFile?.["form-8992"]?.derivation?.triggeredByFactKeys ?? [])
      : [],
  };
}

/*
 * Form 8960's MAGI upper bound: the inclusion reaches AGI through Schedule 1
 * line 8o, and it is never more than Part I line 1, the CFCs' pro rata shares
 * of tested income (irs-8992-face-2025::sec::face-part-i::b01). Line 6 comes
 * from Schedule I-1 when the CFC's answers are stated there (sources.ts).
 * While a share is not stated, the CFC's own line 6 bounds it: a share is
 * never more than line 6 (8992-schedule-a/rows.ts).
 */
export function form8992IncomeUpperBound(inputs: ResolverInputs): number {
  return sum(
    ...scheduleARowSources(inputs)
      .filter((row) => (row.value.testedIncomeOrLoss ?? 0) > 0)
      .map((row) => atLeast(0, row.value.proRataShare ?? row.value.testedIncomeOrLoss)),
  );
}
