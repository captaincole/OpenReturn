/*
 * Form 8615's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). Who Must File condition 1: "The child had more than
 * $2,700 of unearned income" (irs-8615-inst-2025::sec::who-must-file::b01).
 * Unearned income is "all income other than salaries, wages, and other amounts
 * received as pay for work actually performed" (::unearned-income::b01):
 * pensions, unemployment compensation, rents, a trust's income and more, not
 * only the documents' interest and dividends. Line 1 is that amount, figured
 * from the child's return (childReturn.ts): it reads Form 1040 and Schedule 1,
 * which filing the form does not change (it changes only Form 1040 line 16).
 * The test runs only for a child whom conditions 3 to 5 do not rule out
 * (resolveInfo.ts, form8615MayFile), so an adult's return gets no question.
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import { childReturn } from "./childReturn.js";
import type { Form8615FilingInfo } from "./filingInfo.js";
import { BASE_AMOUNT, line1 } from "./lines.js";

/* The settled lines as an accessor: a line that is not ok reads as blank. */
function accessorOf(lines: LineLookup): { readonly [fieldId: string]: unknown } {
  return new Proxy(
    {},
    {
      get: (_, fieldId) => {
        const result = typeof fieldId === "string" ? lines(fieldId) : undefined;
        return result?.ok ? result.value : undefined;
      },
    },
  );
}

/*
 * Files when line 1 is more than $2,700. A missing earned income answer counts
 * as none here; the form asks for it once it files. Waits while a line of the
 * child's return is blank or a gap: that line has its own question or gap.
 */
export function form8615LinesVerdict(lines: LineLookup, info: Form8615FilingInfo): LinesVerdict {
  if (info.form8615MayFile !== true) return "does_not_file";
  const child = childReturn(accessorOf(lines), info.form8615EarnedIncome);
  if (child === undefined || "unsupported" in child) return "waits";
  return line1(child) > BASE_AMOUNT ? "files" : "does_not_file";
}
