/*
 * MANUAL EDIT: written by hand. Every field of every copy reads one cell of
 * the copy (copyBindings.ts): Part I and Part II from the facility
 * (partI.ts), Part III from its tons and rates (partIII.ts), lines 7 to 10
 * from the elections, the K-1 credits and the recapture (copies.ts). A field
 * the copy does not fill is blank: the claimant copy and the pass-through
 * copy have no Part I, and a facility copy has no line 7 or 8.
 */

import { defineForm, type FormatterFn } from "../../defineForm.js";
import catalogJson from "./catalog.json";
import { rateText } from "./cells.js";
import { copyAt, copyBindings, HEADER_ID, identifyingNumber } from "./copyBindings.js";
import type { Form8933FilingInfo } from "./filingInfo.js";
import type { Form8933 } from "./types.js";

const FORM_ID = "form-8933";

export const form8933Bindings = () =>
  copyBindings<Form8933FilingInfo>(catalogJson.fields, FORM_ID, (info) =>
    copyAt(info.form8933Copies, info.form8933CopyIndex),
  );

/* Lines 1g and 2g keep the cents of the rate ($28.43); the default formatter prints whole dollars. */
const perTon: FormatterFn<number> = (value) => rateText(value);

export function register(): void {
  defineForm<Form8933, Form8933FilingInfo>(FORM_ID, {
    bindings: form8933Bindings() as never,
    formatters: {
      [HEADER_ID]: identifyingNumber as never,
      "2.part3.1g_credit_rate": perTon as never,
      "2.part3.2g_credit_rate": perTon as never,
    },
  });
}
