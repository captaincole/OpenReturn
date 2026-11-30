/*
 * MANUAL EDIT: written by hand. Every field of Schedule K (Form 1118) reads
 * one cell of the copy being printed (figures.ts). A field with no cell is
 * blank: nothing applies, or the line waits for Form 1118's answers.
 */

import { defineForm } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import catalogJson from "./catalog.json";
import type { Cell } from "./figures.js";
import type { Form1118ScheduleKFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleK } from "./types.js";

const FORM_PREFIX = "form-1118-schedule-k.";
const HEADER_PREFIX = "0.header.";

type Rule = (form: unknown, info: Form1118ScheduleKFilingInfo) => Cell;

/* One field: the cell of the copy being printed, the copy's gap, or blank. */
function fieldRule(key: string): Rule {
  return (_, info) => {
    const copy = info.form1118ScheduleK?.copies[info.form1118ScheduleKCopyIndex ?? 0];
    if (copy === undefined) return undefined;
    if (copy.gap !== undefined && !key.startsWith(HEADER_PREFIX)) return unsupported(copy.gap);
    return copy.cells[key];
  };
}

export function form1118ScheduleKBindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {};
  for (const { fieldId } of catalogJson.fields) {
    const key = fieldId.slice(FORM_PREFIX.length);
    bindings[key] = fieldRule(key);
  }
  return bindings;
}

export function register(): void {
  defineForm<Form1118ScheduleK, Form1118ScheduleKFilingInfo>("form-1118-schedule-k", {
    // The fields are built in a loop over the catalog, so the record's keys are strings.
    bindings: form1118ScheduleKBindings() as never,
  });
}
