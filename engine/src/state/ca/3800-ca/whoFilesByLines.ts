/*
 * FTB 3800's `filesWhenItsLines` (spec.ts; the mechanism is
 * filesWhenItsLines.ts at the engine's root). Purpose: "The child had unearned
 * income taxable by California of more than $2,700"
 * (ca-3800-inst-2025::sec::purpose::b01). Unearned income includes pensions,
 * rents, royalties, capital gains, K-1 portfolio income, and non-California
 * municipal bond interest (::part-i-child-s-net-unearned-income::b01; R&TC §
 * 17143), not only 1099-INT/1099-DIV. Line 1 is that amount, figured from the
 * child's Form 540 line 17 less California earned income (form.ts), which
 * filing FTB 3800 does not change (it changes only Form 540 line 31). The test
 * runs only for a child whom the other Purpose conditions do not rule out
 * (resolveInfo.ts, form3800CaMayFile), so an adult's return gets no question.
 */

import type { LineLookup, LinesVerdict } from "../../../filesWhenItsLines.js";
import { numberOrBlank } from "../../../money.js";
import type { Form3800CaFilingInfo } from "./filingInfo.js";
import { californiaEarnedIncome } from "./form.js";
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
 * Files when line 1 is more than $2,700. Waits while Form 540 line 17 is blank
 * or a gap: that line has its own question or gap.
 */
export function form3800CaLinesVerdict(
  lines: LineLookup,
  info: Form3800CaFilingInfo,
): LinesVerdict {
  if (info.form3800CaMayFile !== true) return "does_not_file";
  const form = accessorOf(lines);
  const californiaAgi = numberOrBlank(form["form-540.line.17_ca_agi"]);
  if (californiaAgi === undefined) return "waits";
  return line1(californiaAgi, californiaEarnedIncome(form, info)) > BASE_AMOUNT
    ? "files"
    : "does_not_file";
}
