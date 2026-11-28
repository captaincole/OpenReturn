/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule C for each EOR project
 * (copies.ts).
 */

import { defineForm } from "../../defineForm.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleCFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleC } from "./types.js";

const FORM_ID = "form-8933-schedule-c";

export const form8933ScheduleCBindings = () =>
  copyBindings<Form8933ScheduleCFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleCCopies, info.form8933ScheduleCCopyIndex),
  );

export function register(): void {
  defineForm<Form8933ScheduleC, Form8933ScheduleCFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleCBindings() as never,
    formatters: { [HEADER_ID]: identifyingNumber as never },
  });
}
