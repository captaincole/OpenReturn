/*
 * Schedule G (Form 8865) rules: each copy prints one partnership's section
 * 721(c) properties (resolveInfo.ts builds the copies, lines.ts the
 * arithmetic). page1.ts has the header and Parts I and II, page2.ts Parts III
 * to VI. Nothing here reaches another form.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { Form8865ScheduleGFilingInfo } from "./filingInfo.js";
import { page1Bindings } from "./page1.js";
import { page2Bindings } from "./page2.js";
import type { Form8865ScheduleG } from "./types.js";

/* The bindings are built by helpers, so the record's keys are strings. */
type ScheduleGBindings = FormSpec<Form8865ScheduleG, Form8865ScheduleGFilingInfo>["bindings"];

export function register(): void {
  defineForm<Form8865ScheduleG, Form8865ScheduleGFilingInfo>("form-8865-schedule-g", {
    bindings: { ...page1Bindings, ...page2Bindings } as ScheduleGBindings,
  });
}
