/*
 * Schedule O (Form 5471), one copy per corporation (spec.ts). The header and
 * Part I (headerBindings.ts), Part II Sections A and B
 * (shareholderBindings.ts), C and D (stockBindings.ts), E and F
 * (reorganizationBindings.ts). The schedule sends no amount to the return.
 */

import { defineForm } from "../../defineForm.js";
import type { FormBindings } from "./copy.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";
import { headerBindings, partIBindings } from "./headerBindings.js";
import { sectionEBindings, sectionFBindings } from "./reorganizationBindings.js";
import { sectionABindings, sectionBBindings } from "./shareholderBindings.js";
import { amountFormatters, sectionCBindings, sectionDBindings } from "./stockBindings.js";
import type { Form5471ScheduleO } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleO, Form5471ScheduleOFilingInfo>("form-5471-schedule-o", {
    // Each part keys its rules by field (copy.ts Bindings); the keys are the catalog's.
    bindings: {
      ...headerBindings,
      ...partIBindings,
      ...sectionABindings,
      ...sectionBBindings,
      ...sectionCBindings,
      ...sectionDBindings,
      ...sectionEBindings,
      ...sectionFBindings,
    } as FormBindings,
    formatters: amountFormatters,
  });
}
