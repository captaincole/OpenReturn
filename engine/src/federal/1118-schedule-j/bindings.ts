/*
 * MANUAL EDIT: written by hand. Every field of Schedule J (Form 1118) reads one
 * cell of the schedule's figures (figures.ts). A field with no cell is blank:
 * nothing applies. When the schedule cannot be computed, every amount and
 * label is unsupported with the reason, and the header still prints.
 */

import { defineForm } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import catalogJson from "./catalog.json";
import { parenthesizedFields } from "./cells.js";
import type { Form1118ScheduleJFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleJ } from "./types.js";

const FORM_PREFIX = "form-1118-schedule-j.";
const HEADER_PREFIX = "0.header.";

type Rule = (form: unknown, info: Form1118ScheduleJFilingInfo) => unknown;

/* One field: its cell, the schedule's gap, or blank. */
function fieldRule(key: string): Rule {
  return (_, info) => {
    const figures = info.form1118ScheduleJ;
    if (figures === undefined) return undefined;
    if (figures.gap !== undefined && !key.startsWith(HEADER_PREFIX))
      return unsupported(figures.gap);
    return figures.cells[key];
  };
}

export function form1118ScheduleJBindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {};
  for (const { fieldId } of catalogJson.fields) {
    const key = fieldId.slice(FORM_PREFIX.length);
    bindings[key] = fieldRule(key);
  }
  return bindings;
}

/* A box that ends in the form's printed ")": a trailing space keeps the last digit clear of it. */
const beforeClosingParenthesis = (value: unknown): string => `${formatDollars(value as number)} `;

export function register(): void {
  defineForm<Form1118ScheduleJ, Form1118ScheduleJFilingInfo>("form-1118-schedule-j", {
    // The fields are built in a loop over the catalog, so the record's keys are strings.
    bindings: form1118ScheduleJBindings() as never,
    formatters: Object.fromEntries(
      parenthesizedFields().map((key) => [key, beforeClosingParenthesis]),
    ) as never,
  });
}
