import { CA_CAPITAL_LOSS_CARRYOVER_KEY } from "../../../facts/index.js";
import { resolve4797Info } from "../../../federal/4797/resolveInfo.js";
import { missingInputs, num, type ResolverInputs } from "../../../resolverInputs.js";
import { asFullYearResident, formOnly540Gap } from "../540nr/californiaForms.js";
import { californiaK1Amount } from "../k1California.js";
import type { CaliforniaSection1231Gain } from "../schedule-d-1/filingInfo.js";
import { resolveScheduleD1Info } from "../schedule-d-1/resolveInfo.js";
import { qofInclusionRows } from "../schedule-d-ca/qof.js";
import { capitalFiguresWith, federalCapitalLossCarryover } from "../schedule-d-ca/resolveInfo.js";
import type { ScheduleD540NRFilingInfo } from "./filingInfo.js";
import { withSourceGaps, type ScheduleD540NRFigures } from "./lines.js";
import { scheduleD540NRMustFile } from "./mustFile.js";
import { federalSourcesNotCarried } from "./sources.js";

/*
 * Line 1's section 1231 row: "Forms 540 and 540NR filers, enter the gain on
 * Schedule D (540 or 540NR), line 1" (Schedule D-1, under lines 7 and 9). The
 * schedule reports gains "as if they were full-year residents" (::purpose::b01),
 * so the gain is Schedule D-1's for the same facts on a resident's return. When
 * that return would file Schedule D-1 (its gain is not the federal one), this
 * return needs it, and the engine figures it for Form 540 only: a gap. Else
 * Schedule D-1 does not file and its gain is the federal Form 4797 gain.
 */
function section1231AsResident(inputs: ResolverInputs): {
  gain: CaliforniaSection1231Gain | undefined;
  gap: string | undefined;
} {
  if (resolve4797Info(inputs).mustFile?.["form-4797"]?.value !== true) {
    return { gain: undefined, gap: undefined };
  }
  const resident = resolveScheduleD1Info(asFullYearResident(inputs));
  if (resident.mustFile?.["schedule-d-1"]?.value === true) {
    return {
      gain: undefined,
      gap: `${formOnly540Gap("schedule-d-1")} Line 1 takes its section 1231 gain.`,
    };
  }
  return { gain: resident.californiaSection1231Gain, gap: undefined };
}

/*
 * Lines 1 to 9 and 11, with the gap of an amount line 1 cannot carry. A
 * qualified opportunity fund gain included this year is a line 1 row when
 * California did not tax it when it was realized, as on Schedule D (540)
 * (ca-540nr-sched-d-inst-2025::sec::line-1::b04; schedule-d-ca/qof.ts; law
 * audit schedule-d-540nr-F4). A deferral needs no row: the sale's row keeps
 * its whole gain.
 */
function figuresOf(
  inputs: ResolverInputs,
  carryover: number | undefined,
  carryoverMissing: boolean,
): ScheduleD540NRFigures {
  const section1231 = section1231AsResident(inputs);
  const qof = qofInclusionRows(inputs);
  const figures = capitalFiguresWith(
    inputs,
    carryover,
    carryoverMissing,
    section1231.gain,
    k1CapitalGain(inputs),
    { rows: qof.rows, waits: qof.waitingKeys.length > 0 },
  );
  return withSourceGaps(figures, federalSourcesNotCarried(inputs) ?? section1231.gap);
}

/*
 * Line 2: "Combine gain(s) and loss(es) from all California Schedule(s) K-1"
 * (ca-540nr-sched-d-inst-2025::sec::line-2-net-gain-or-loss-shown-on-california-schedule-s-k-1-100s-541-565-and-568::b01),
 * the same amount Schedule D (540) line 2 takes: each K-1 holding whose federal
 * net gain reaches federal Schedule D lines 5 and 12 states it.
 */
const k1CapitalGain = (inputs: ResolverInputs) =>
  californiaK1Amount(inputs, ["schedule_d_line_5", "schedule_d_line_12"], "californiaCapitalGain");

/*
 * Schedule D (540NR): who files (mustFile.ts), line 6's question, and lines 1
 * to 11. Line 6 is asked as on Schedule D (540): when the federal return
 * carries a loss over and no California amount is stated
 * (ca-540nr-sched-d-inst-2025::sec::line-6-california-capital-loss-carryover-from-2024::b01).
 */
export function resolveScheduleD540NRInfo(inputs: ResolverInputs): ScheduleD540NRFilingInfo {
  const resolution = scheduleD540NRMustFile(inputs);
  const files = resolution.value === true;
  const californiaCarryover = num(inputs, CA_CAPITAL_LOSS_CARRYOVER_KEY);
  const asked =
    files && federalCapitalLossCarryover(inputs) > 0
      ? missingInputs({ [CA_CAPITAL_LOSS_CARRYOVER_KEY]: californiaCarryover })
      : [];
  // Line 2: each K-1 holding with a federal capital gain states its California gain.
  const k1Asked = files ? k1CapitalGain(inputs).waitingKeys : [];
  // Line 1: did California tax a fund gain included this year when it was realized?
  const qofAsked = files ? qofInclusionRows(inputs).waitingKeys : [];
  const base = {
    mustFile: { "schedule-d-540nr": resolution },
    missingInputs: { "schedule-d-540nr": [...asked, ...k1Asked, ...qofAsked] },
  };
  if (!files) return base;
  return {
    ...base,
    scheduleD540NRFigures: figuresOf(inputs, californiaCarryover, asked.length > 0),
  };
}
