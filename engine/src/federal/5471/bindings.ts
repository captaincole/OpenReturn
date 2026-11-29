/*
 * Form 5471, one copy per foreign corporation (spec.ts). Each page's rules are
 * in their own file: page 1 above Schedule A (headerBindings.ts), Schedules A
 * and B (holdingBindings.ts), Schedules C and F (statementBindings.ts),
 * Schedule G (otherInfoBindings.ts) and Schedule I (incomeBindings.ts).
 */

import { defineForm } from "../../defineForm.js";
import type { FormBindings } from "./copy.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import { headerBindings } from "./headerBindings.js";
import { holdingBindings } from "./holdingBindings.js";
import { incomeBindings } from "./incomeBindings.js";
import { otherInfoBindings } from "./otherInfoBindings.js";
import { statementBindings } from "./statementBindings.js";
import type { Form5471 } from "./types.js";

export function register(): void {
  defineForm<Form5471, Form5471FilingInfo>("form-5471", {
    // Each part keys its rules by field (copy.ts Bindings); the keys are the catalog's.
    bindings: {
      ...headerBindings,
      ...holdingBindings,
      ...statementBindings,
      ...otherInfoBindings,
      ...incomeBindings,
    } as FormBindings,
  });
}
