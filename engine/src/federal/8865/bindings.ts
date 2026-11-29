/*
 * Form 8865 rules: each copy prints one foreign partnership (resolveInfo.ts
 * builds the copies). The fields are in one file per part of the paper form:
 * page1.ts (header, items A to H, lines 11 to 14, signature), schedulesA.ts
 * (Schedules A to A-3), statementBindings.ts (Schedules B and K),
 * booksBindings.ts (Schedules L, M, M-1, M-2) and transactionBindings.ts
 * (Schedule N). Nothing here reaches another form.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { booksBindings } from "./booksBindings.js";
import type { Form8865FilingInfo } from "./filingInfo.js";
import { page1Bindings } from "./page1.js";
import { schedulesABindings } from "./schedulesA.js";
import { statementBindings } from "./statementBindings.js";
import { transactionBindings } from "./transactionBindings.js";
import type { Form8865 } from "./types.js";

/* The bindings are built by helpers, so the record's keys are strings. */
type Form8865Bindings = FormSpec<Form8865, Form8865FilingInfo>["bindings"];

export function register(): void {
  defineForm<Form8865, Form8865FilingInfo>("form-8865", {
    bindings: {
      ...page1Bindings,
      ...schedulesABindings,
      ...statementBindings,
      ...booksBindings,
      ...transactionBindings,
    } as Form8865Bindings,
  });
}
