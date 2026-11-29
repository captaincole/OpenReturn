/*
 * Schedule E (Form 5471), one copy per separate category of each foreign
 * corporation, and a TOTAL copy (spec.ts, copies.ts). The header and Part II
 * (headerBindings.ts), Parts I and III (partBindings.ts) and Schedule E-1
 * (earningsBindings.ts) each keep their rules in their own file.
 */

import { defineForm } from "../../defineForm.js";
import type { FormBindings } from "./copy.js";
import { earningsBindings } from "./earningsBindings.js";
import type { Form5471ScheduleEFilingInfo } from "./filingInfo.js";
import { headerBindings } from "./headerBindings.js";
import { partBindings } from "./partBindings.js";
import type { Form5471ScheduleE } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleE, Form5471ScheduleEFilingInfo>("form-5471-schedule-e", {
    // Each part keys its rules by field (copy.ts Bindings); the keys are the catalog's.
    bindings: { ...headerBindings, ...partBindings, ...earningsBindings } as FormBindings,
  });
}
