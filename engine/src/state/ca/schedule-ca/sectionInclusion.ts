/*
 * MANUAL EDIT: line 8n, the section 951(a) inclusion from a controlled foreign
 * corporation (federal Form 5471 Schedule I on Schedule 1 line 8n). California
 * does not conform: "If you included the amount as income for federal
 * purposes on line 8n, column A, enter the amount on line 8n, column B"
 * (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03). Column A copies
 * federal Schedule 1 line 8n, and column B takes the same amount out. Both are
 * blank when line 8n is blank (no Form 5471 Schedule I amount).
 *
 * Line 8o, the section 951A(a) inclusion (GILTI, federal Form 8992 Part II
 * line 5 on Schedule 1 line 8o), the same way: "California law does not
 * conform. If you included GILTI as income for federal purposes on line 8o,
 * column A, enter the amount on line 8o, column B" (::b03).
 */

import type { FormSpec } from "../../../defineForm.js";
import { numberOrBlank } from "../../../money.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

/* A copied federal amount prints only when it is not 0. */
function amountIfNonzero(value: unknown): number | undefined {
  const amount = numberOrBlank(value);
  return amount === 0 ? undefined : amount;
}

export const sectionInclusionBindings: Bindings = {
  "1.line.b8n_federal": (form) => amountIfNonzero(form["schedule-1.0.line.8n"]),
  "1.line.b8n_subtractions": (form) => amountIfNonzero(form["1.line.b8n_federal"]),
  "1.line.b8o_federal": (form) => amountIfNonzero(form["schedule-1.0.line.8o"]),
  "1.line.b8o_subtractions": (form) => amountIfNonzero(form["1.line.b8o_federal"]),
};
