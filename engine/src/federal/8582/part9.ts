/*
 * Form 8582 Part IX: an activity listed in Part VII whose losses are reported
 * on two or more forms or schedules shares its unallowed loss among them
 * (irs-8582-inst-2025::sec::parts-viii-and-ix::b01,
 * part-ix-activities-with-losses-reported-on-two::b01–b04, part-ix::b01). The
 * forms kept apart are Schedules C, E and F, Form 8949 Parts I and II, and
 * Forms 4684 (Section B), 4797 (Parts I and II) and 4835 (b01); the engine
 * puts a rental's own schedule and Form 4797's two parts on the form.
 */

import { atLeast, sum } from "../../money.js";
import {
  scheduleIncome,
  scheduleLoss,
  type OtherForm,
  type PassiveActivity,
} from "./activities.js";
import { ratioText, scaledRatios, sharesOf } from "./ratios.js";

/* Where an activity reports a loss: its own schedule (Schedule E), or another form. */
export type ReportingForm = "schedule" | OtherForm;

/* The other forms in the order Part IX lists them, after the activity's own schedule. */
export const OTHER_FORMS: ReadonlyArray<OtherForm> = ["form4797_part_i", "form4797_part_ii"];

/* One form's line 1a and line 1b, column (a). */
export interface LossEntry {
  form: ReportingForm;
  /* Line 1a: the net loss plus the prior-year unallowed loss reported on this form. */
  line1a: number;
  /* Line 1b: the net income from the activity reported on the same form; 0 when none. */
  line1b: number;
}

export interface Part9Block extends LossEntry {
  /* Line 1c, column (b): line 1a less line 1b, not less than zero. */
  difference: number;
  /* Column (c). */
  ratio: string;
  /* Column (d): the activity's Part VII column (c) times the ratio; 0 when column (b) is 0. */
  unallowed: number;
  /* Column (e): line 1a less column (d). */
  allowed: number;
}

/*
 * The forms that report a loss of the activity (line 1a above zero). Its own
 * schedule takes the current year loss and the prior-year unallowed loss, with
 * its income as line 1b (QUESTIONS.md: the carried loss is on the schedule);
 * each other form takes its net loss. part-ix-activities-with-losses-reported-on-two::b02.
 */
export function lossEntriesOf(rows: PassiveActivity[]): LossEntry[] {
  const schedule: LossEntry = {
    form: "schedule",
    line1a: sum(...rows.map((row) => scheduleLoss(row) + row.priorUnallowedLoss)),
    line1b: sum(...rows.map(scheduleIncome)),
  };
  const others = OTHER_FORMS.map((form): LossEntry => {
    const net = sum(
      ...rows
        .flatMap((row) => row.otherForms ?? [])
        .flatMap((entry) => (entry.form === form ? [entry.net] : [])),
    );
    return { form, line1a: atLeast(0, -net), line1b: 0 };
  });
  return [schedule, ...others].filter((entry) => entry.line1a > 0);
}

/*
 * Columns (b) to (e) of each form (part-ix-activities-with-losses-reported-on-two::b03–b04,
 * part-ix::b01). Only a form with an amount in column (b) shares the ratio and
 * column (d), so a zero column (b) has a zero ratio and column (d).
 *
 * DECISION (2026-11-29, by the author, 8582-1): the instructions' example keeps
 * cents: "28% rate loss: 0.25 x $3,130 = $782.50 ... Non-28%-rate loss: 0.75 x
 * $3,130 = $2,347.50" (irs-8582-inst-2025::sec::part-ix-2::b01). The Form 1040
 * instructions round each line to whole dollars ("Rounding Off to Whole
 * Dollars", CLAUDE.md). The engine rounds column (d) to the nearest dollar and
 * gives the last form the remainder, so column (d) totals Part VII column (c)
 * as Parts VI and VII do: $783 and $2,347 in the example. Whole dollars are the
 * rule for every other line of the return, and the example's cents are its
 * arithmetic, not a rule.
 */
export function part9Blocks(entries: LossEntry[], activityUnallowed: number): Part9Block[] {
  const differences = entries.map((entry) => atLeast(0, entry.line1a - entry.line1b));
  const sharing = differences.flatMap((difference, index) => (difference > 0 ? [index] : []));
  const ratios = scaledRatios(sharing.map((index) => differences[index]));
  const shares = sharesOf(ratios, activityUnallowed);
  return entries.map((entry, index) => {
    const at = sharing.indexOf(index);
    const unallowed = at < 0 ? 0 : shares[at];
    return {
      ...entry,
      difference: differences[index],
      ratio: ratioText(at < 0 ? 0 : ratios[at]),
      unallowed,
      allowed: entry.line1a - unallowed,
    };
  });
}

/* The Total row: columns (b), (d) and (e); column (c) prints 1.00 on the form. */
export function part9Totals(blocks: Part9Block[]) {
  return {
    difference: sum(...blocks.map((block) => block.difference)),
    unallowed: sum(...blocks.map((block) => block.unallowed)),
    allowed: sum(...blocks.map((block) => block.allowed)),
  };
}
