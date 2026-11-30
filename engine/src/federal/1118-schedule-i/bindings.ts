/*
 * MANUAL EDIT: written by hand. Every field of Schedule I (Form 1118) reads
 * one cell of the copy being printed (figures.ts). A field with no cell is
 * blank: nothing applies. A copy with a gap prints its header and makes every
 * other field unsupported.
 */

import { defineForm } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import catalogJson from "./catalog.json";
import type { ScheduleICell } from "./figures.js";
import type { Form1118ScheduleIFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleI } from "./types.js";

const FORM_PREFIX = "form-1118-schedule-i.";
const HEADER_PREFIX = "0.header.";

type Rule = (
  form: unknown,
  info: Form1118ScheduleIFilingInfo,
) => ScheduleICell | ReturnType<typeof unsupported>;

/* One field: the cell of the copy being printed, its gap, or blank. */
function fieldRule(key: string): Rule {
  return (_, info) => {
    const copy = info.form1118ScheduleI?.[info.form1118ScheduleICopyIndex ?? 0];
    if (copy === undefined) return undefined;
    if (copy.gap !== undefined && !key.startsWith(HEADER_PREFIX)) return unsupported(copy.gap);
    return copy.cells[key];
  };
}

export function form1118ScheduleIBindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {};
  for (const { fieldId } of catalogJson.fields) {
    const key = fieldId.slice(FORM_PREFIX.length);
    bindings[key] = fieldRule(key);
  }
  return bindings;
}

export function register(): void {
  defineForm<Form1118ScheduleI, Form1118ScheduleIFilingInfo>("form-1118-schedule-i", {
    // The fields are built in a loop over the catalog, so the record's keys are strings.
    bindings: form1118ScheduleIBindings() as never,
  });
}
