/*
 * Schedule P (540NR). Every field of the catalog gets its rule here:
 * - Part I, lines 22 to 24 and Part III: Schedule P (540)'s rule of the same
 *   line (fromScheduleP.ts), with the gap of a form the engine figures for
 *   Form 540 only when this return needs it (FTB 3526 on lines 7 and 14, the
 *   credit forms on the Part III rows, partIII.ts).
 * - Part II lines 25 to 45 (partII.ts, with the stated California parts of
 *   californiaParts.ts), Part III lines 1, 2, 10's blank and 22 (partIII.ts),
 *   and Section B1, lines 12 to 15 (sectionB1.ts).
 * The unsupported list is empty: a case the engine cannot figure is a gap
 * inside its binding.
 */

import { defineForm, type FormSpec } from "../../../defineForm.js";
import { gapFor } from "../540nr/form540NRBinding.js";
import { SCHEDULE_P_BINDINGS } from "../schedule-p/bindings.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import catalog from "./catalog.json";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import {
  fromScheduleP,
  scheduleP540FieldOf,
  type Bind,
  type SchedulePMethod,
} from "./fromScheduleP.js";
import { PART_I_BINDINGS } from "./partI.js";
import { PART_II_BINDINGS, ftb3526Gap } from "./partII.js";
import { PART_III_BINDINGS, creditFormsOf } from "./partIII.js";
import type { ScheduleP540NR } from "./types.js";

type Spec = FormSpec<ScheduleP540NR, ScheduleP540NRFilingInfo>;

const FORM_PREFIX = "schedule-p-540nr.";

/* Part I line 14 adds line 7, which reads FTB 3526 for a return that itemizes (partI.ts). */
const READS_FTB_3526: readonly string[] = ["0.line.14_total_adjustments_preferences"];

/* Schedule P (540)'s rule of the same line. */
function scheduleP540Rule(field: string): Bind | undefined {
  const field540 = scheduleP540FieldOf(field);
  if (field540 === undefined) return undefined;
  const method = SCHEDULE_P_BINDINGS[field540] as SchedulePMethod | undefined;
  return method ? fromScheduleP(method) : undefined;
}

/* The gap a field takes first: FTB 3526 for an itemizer (partII.ts), or its credit forms. */
function gapOf(field: string): Bind | undefined {
  if (READS_FTB_3526.includes(field)) return ftb3526Gap;
  const forms = creditFormsOf(field);
  return forms.length === 0 ? undefined : (_, info) => gapFor(info, ...forms);
}

function ruleOf(field: string): Bind {
  const own = PART_I_BINDINGS[field] ?? PART_II_BINDINGS[field] ?? PART_III_BINDINGS[field];
  if (own) return own;
  const rule = scheduleP540Rule(field);
  if (rule === undefined) throw new Error(`Schedule P (540NR) ${field} has no rule.`);
  const gap = gapOf(field);
  return gap === undefined ? rule : (form, info) => gap(form, info) ?? rule(form, info);
}

/* Every field's rule, by field; whoFilesByLines.ts refigures some of them. */
export const SCHEDULE_P_540NR_BINDINGS: Readonly<Record<string, Bind>> = Object.fromEntries(
  catalog.fields.map(({ fieldId }) => {
    const field = fieldId.slice(FORM_PREFIX.length);
    return [field, ruleOf(field)];
  }),
);

export function register(): void {
  defineForm<ScheduleP540NR, ScheduleP540NRFilingInfo>("schedule-p-540nr", {
    bindings: withRdpPartnerGaps("schedule-p-540nr", SCHEDULE_P_540NR_BINDINGS) as Spec["bindings"],
    unsupported: {},
  });
}
