/*
 * Schedule K-1 (Form 8865) rules: each copy prints one partner's K-1 for one
 * partnership (resolveInfo.ts builds the copies). partsIAndII.ts has the
 * header and Parts I and II, partIII.ts the boxes. Nothing here reaches
 * another form: the filer's own share reaches Form 1040 through his K-1 fact
 * and the pass-through layers.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { Form8865ScheduleK1FilingInfo } from "./filingInfo.js";
import { partIIIBindings } from "./partIII.js";
import { partsIAndIIBindings } from "./partsIAndII.js";
import type { Form8865ScheduleK1 } from "./types.js";

/* The bindings are built by helpers, so the record's keys are strings. */
type ScheduleK1Bindings = FormSpec<Form8865ScheduleK1, Form8865ScheduleK1FilingInfo>["bindings"];

export function register(): void {
  defineForm<Form8865ScheduleK1, Form8865ScheduleK1FilingInfo>("form-8865-schedule-k-1", {
    bindings: { ...partsIAndIIBindings, ...partIIIBindings } as ScheduleK1Bindings,
  });
}
