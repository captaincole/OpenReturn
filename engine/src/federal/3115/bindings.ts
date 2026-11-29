/*
 * Form 3115, Application for Change in Accounting Method (Rev. December 2022),
 * one copy per change (spec.ts). Each part's rules are in its own file:
 * header.ts (page 1 and the signatures), requests.ts (Parts I to III),
 * adjustment.ts (Part IV and Schedule A), schedules.ts (Schedules D and E).
 * Schedules B and C have no fill-in fields: they ask for attachments only.
 */

import { defineForm } from "../../defineForm.js";
import { adjustmentBindings, adjustmentFormatters } from "./adjustment.js";
import type { Form3115FilingInfo } from "./filingInfo.js";
import { headerBindings, headerFormatters, signingBindings } from "./header.js";
import { requestBindings, requestFormatters } from "./requests.js";
import { scheduleBindings } from "./schedules.js";
import type { Form3115 } from "./types.js";

export function register(): void {
  defineForm<Form3115, Form3115FilingInfo>("form-3115", {
    bindings: {
      ...headerBindings,
      ...signingBindings,
      ...requestBindings,
      ...adjustmentBindings,
      ...scheduleBindings,
    },
    formatters: { ...headerFormatters, ...requestFormatters, ...adjustmentFormatters },
  });
}
