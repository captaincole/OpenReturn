/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule A for each supplier
 * (copies.ts).
 */

import { defineForm } from "../../defineForm.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleAFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleA } from "./types.js";

const FORM_ID = "form-8933-schedule-a";

export const form8933ScheduleABindings = () =>
  copyBindings<Form8933ScheduleAFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleACopies, info.form8933ScheduleACopyIndex),
  );

export function register(): void {
  defineForm<Form8933ScheduleA, Form8933ScheduleAFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleABindings() as never,
    formatters: { [HEADER_ID]: identifyingNumber as never },
  });
}
