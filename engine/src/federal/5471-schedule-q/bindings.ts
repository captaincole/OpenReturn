/*
 * Schedule Q (Form 5471), CFC income by CFC income groups: one copy for each
 * Schedule Q the filer states for a corporation, and the TOTAL copy the engine
 * adds (copies.ts). The amounts are the filer's from the corporation's books;
 * the engine adds the totals and figures columns (xi) and (xvi) (lines.ts).
 * No amount goes to Form 1040: the schedule feeds the Form 5471 worksheets
 * and Schedule I-1 (QUESTIONS.md, "Links to join").
 */

import { defineForm } from "../../defineForm.js";
import type { FormBindings } from "./copy.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";
import { headerBindings } from "./headerBindings.js";
import { rowBindings } from "./rowBindings.js";
import type { Form5471ScheduleQ } from "./types.js";

const bindings = { ...headerBindings, ...rowBindings } as FormBindings;

export function register(): void {
  defineForm<Form5471ScheduleQ, Form5471ScheduleQFilingInfo>("form-5471-schedule-q", {
    bindings,
  });
}
