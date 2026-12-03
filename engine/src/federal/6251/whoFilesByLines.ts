/*
 * Form 6251's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). Who must file
 * (irs-6251-inst-2025::sec::who-must-file::b01): statement 1, "Form 6251, line 7,
 * is greater than line 10", and statement 4, "The total of Form 6251, lines 2c
 * through 3, is negative and line 7 would be greater than line 10 if you didn't
 * take into account lines 2c through 3". The tax is "the excess (if any) of ...
 * the tentative minimum tax ... over ... the regular tax"
 * (usc-26-2025::sec::s55::a), so a return can owe it with no other reason to
 * file. Statements 2 and 3 (the credit forms) are the resolver's.
 *
 * Statement 4 refigures lines 4, 6 and 7 with the bindings' own functions on the
 * form's lines with lines 2c through 3 as 0, so its arithmetic is the form's.
 * Line 10 reads Form 1040 line 16 and Schedule 2 line 1z, not line 17, so
 * filing the form changes neither line.
 */

import type { FormAccessor } from "../../defineForm.js";
import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import { numberOrBlank, sum } from "../../money.js";
import type { DerivationResult } from "../../types.js";
import { partILines, type AmtInfo } from "./adjustments.js";
import { line4, line6, line7 } from "./bindings.js";
import type { Form6251 } from "./types.js";

const FORM_ID = "form-6251";
const fullId = (fieldId: string): string =>
  fieldId.startsWith("form-") || fieldId.startsWith("schedule-")
    ? fieldId
    : `${FORM_ID}.${fieldId}`;
const LINE_4 = fullId("0.line.4_alternative_minimum_taxable_income");
const LINE_6 = fullId("0.line.6_amti_less_exemption");
const LINE_7 = fullId("0.line.7_tax_on_line_6");
const LINE_10 = fullId("0.line.10_regular_tax_less_credits");
const BEFORE_LINE_2C = new Set(
  [
    "0.line.1b_taxable_income_start",
    "0.line.2a_taxes_or_standard_deduction",
    "0.line.2b_tax_refund",
  ].map(fullId),
);
const LINES_2C_TO_3 = partILines()
  .map(fullId)
  .filter((fieldId) => !BEFORE_LINE_2C.has(fieldId));

/* A line's amount; "gap" for an engine gap; undefined while it waits or is blank. */
type Amount = number | "gap" | undefined;

function amountOf(result: DerivationResult<unknown> | undefined): Amount {
  if (result === undefined) return undefined;
  if (result.ok) return numberOrBlank(result.value);
  return result.unsupported === true ? "gap" : undefined;
}

/* A binding's own result as an amount: a number, a gap, or blank. */
const bindingAmount = (value: unknown): Amount =>
  typeof value === "object" && value !== null ? "gap" : numberOrBlank(value);

/* The lines as the bindings read them (short or full ids), with some lines replaced. */
function viewOf(lines: LineLookup, replaced: Record<string, number>): FormAccessor<Form6251> {
  const view = new Proxy(
    {},
    {
      get(_target, key) {
        if (typeof key !== "string") return undefined;
        const fieldId = fullId(key);
        if (Object.hasOwn(replaced, fieldId)) return replaced[fieldId];
        const result = lines(fieldId);
        return result?.ok ? result.value : undefined;
      },
    },
  );
  return view as FormAccessor<Form6251>;
}

/* "left is more than right", when both are known; a left of 0 is never more. */
function isMore(left: Amount, right: Amount): LinesVerdict {
  if (left === "gap") return "gap";
  if (left === undefined) return "waits";
  if (left <= 0) return "does_not_file";
  if (right === "gap") return "gap";
  if (right === undefined) return "waits";
  return left > right ? "files" : "does_not_file";
}

/* Line 7 figured by the bindings with lines 2c through 3 as 0. */
function line7WithoutLines2cTo3(lines: LineLookup, info: AmtInfo): Amount {
  const zeroed = Object.fromEntries(LINES_2C_TO_3.map((fieldId) => [fieldId, 0]));
  const line4Without = bindingAmount(line4(viewOf(lines, zeroed), info));
  if (typeof line4Without !== "number") return line4Without;
  const withLine4 = { ...zeroed, [LINE_4]: line4Without };
  const line6Without = bindingAmount(line6(viewOf(lines, withLine4), info));
  if (typeof line6Without !== "number") return line6Without;
  return bindingAmount(line7(viewOf(lines, { ...withLine4, [LINE_6]: line6Without }), info));
}

/* Statement 4, read once statement 1 is known not to hold: every line 2c to 3 is settled. */
function statement4(lines: LineLookup, info: AmtInfo): LinesVerdict {
  const adjustments = LINES_2C_TO_3.map((fieldId) => amountOf(lines(fieldId)));
  if (adjustments.includes("gap")) return "gap";
  if (sum(...adjustments) >= 0) return "does_not_file";
  return isMore(line7WithoutLines2cTo3(lines, info), amountOf(lines(LINE_10)));
}

/* Statements 1 and 4 read from the form's lines. */
export function form6251LinesVerdict(lines: LineLookup, info: AmtInfo): LinesVerdict {
  const statement1 = isMore(amountOf(lines(LINE_7)), amountOf(lines(LINE_10)));
  return statement1 === "does_not_file" ? statement4(lines, info) : statement1;
}
