/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule B for each site (copies.ts).
 */

import { defineForm } from "../../defineForm.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleBFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleB } from "./types.js";

const FORM_ID = "form-8933-schedule-b";

export const form8933ScheduleBBindings = () =>
  copyBindings<Form8933ScheduleBFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleBCopies, info.form8933ScheduleBCopyIndex),
  );

export function register(): void {
  defineForm<Form8933ScheduleB, Form8933ScheduleBFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleBBindings() as never,
    formatters: { [HEADER_ID]: identifyingNumber as never },
  });
}
