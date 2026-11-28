/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy
 * printed (8933/copyBindings.ts), one Schedule D for each supplier of each
 * recapture event (copies.ts).
 */

import { defineForm, type FormatterFn } from "../../defineForm.js";
import { rateText } from "../8933/cells.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "../8933/copyBindings.js";
import catalogJson from "./catalog.json";
import type { Form8933ScheduleDFilingInfo } from "./filingInfo.js";
import type { Form8933ScheduleD } from "./types.js";

const FORM_ID = "form-8933-schedule-d";

export const form8933ScheduleDBindings = () =>
  copyBindings<Form8933ScheduleDFilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933ScheduleDCopies, info.form8933ScheduleDCopyIndex),
  );

/* Column (e) keeps the cents of the rate ($30.07); the default formatter prints whole dollars. */
const perTon: FormatterFn<number> = (value) => rateText(value);

export function register(): void {
  defineForm<Form8933ScheduleD, Form8933ScheduleDFilingInfo>(FORM_ID, {
    bindings: form8933ScheduleDBindings() as never,
    formatters: {
      [HEADER_ID]: identifyingNumber as never,
      "3.part3.8a_credit_rate_col_e": perTon as never,
      "3.part3.8b_credit_rate_col_e": perTon as never,
      "3.part3.8c_credit_rate_col_e": perTon as never,
    },
  });
}
