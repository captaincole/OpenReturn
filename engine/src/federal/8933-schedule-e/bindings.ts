/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule E for each election
 * (copies.ts).
 */

import { defineForm } from "../../defineForm.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleEFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleE } from "./types.js";

const FORM_ID = "form-8933-schedule-e";

export const form8933ScheduleEBindings = () =>
  copyBindings<Form8933ScheduleEFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleECopies, info.form8933ScheduleECopyIndex),
  );

export function register(): void {
  defineForm<Form8933ScheduleE, Form8933ScheduleEFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleEBindings() as never,
    formatters: { [HEADER_ID]: identifyingNumber as never },
  });
}
