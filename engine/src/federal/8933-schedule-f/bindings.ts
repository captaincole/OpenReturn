/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule F for each supplier of each
 * utilization facility (copies.ts).
 */

import { defineForm } from "../../defineForm.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleFFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleF } from "./types.js";

const FORM_ID = "form-8933-schedule-f";

export const form8933ScheduleFBindings = () =>
  copyBindings<Form8933ScheduleFFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleFCopies, info.form8933ScheduleFCopyIndex),
  );

export function register(): void {
  defineForm<Form8933ScheduleF, Form8933ScheduleFFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleFBindings() as never,
    formatters: { [HEADER_ID]: identifyingNumber as never },
  });
}
