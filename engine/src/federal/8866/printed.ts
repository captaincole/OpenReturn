/*
 * How the plan prints on each copy of Form 8866. The first copy is the whole
 * form. A later copy holds the next prior-year columns: "On the additional
 * Forms 8866, enter your name, identifying number, and tax year. Complete lines
 * 1 through 8 (as applicable), but do not enter totals in column (c). Enter
 * totals only in column (c) of the first Form 8866"
 * (irs-8866-inst-2025::sec::identifying-number::b01). Form 8697 prints its
 * copies the same way (federal/8697/printed.ts).
 */

import { numberOrBlank, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { ein, type EIN } from "../../values.js";
import { depositOf, type UsableDeposit } from "../8697/deposit.js";
import type { Form8866FilingInfo } from "./filingInfo.js";
import { COLUMNS_PER_FORM, RECOMPUTATION_YEAR, recomputationYearLine3 } from "./lines.js";
import type { Form8866Plan, Form8866Totals, PlannedColumn } from "./plan.js";

export type Value = number | string | boolean;
export type Accessor = { readonly [fieldId: string]: unknown };
export type Binding = (form: Accessor, info: Form8866FilingInfo) => Value | Unsupported | undefined;
type PlanPick = (
  plan: Form8866Plan,
  info: Form8866FilingInfo,
  form: Accessor,
) => Value | Unsupported | undefined;

const copyIndexOf = (info: Form8866FilingInfo): number => info.form8866CopyIndex ?? 0;

/* A line of the form, on every copy: blank with no plan; unsupported with a gap in the fact. */
export function planLine(pick: PlanPick): Binding {
  return (form, info) => {
    const plan = info.form8866;
    if (plan === undefined) return undefined;
    if (plan.gap !== undefined) return unsupported(plan.gap);
    return pick(plan, info, form);
  };
}

/* A line of the first copy only. */
export function firstCopyLine(pick: PlanPick): Binding {
  return planLine((plan, info, form) =>
    copyIndexOf(info) === 0 ? pick(plan, info, form) : undefined,
  );
}

/* The column this copy prints at `index` (0 = column (a)); undefined when the copy does not use it. */
export function columnLine(
  index: number,
  pick: (column: PlannedColumn) => Value | undefined,
): Binding {
  return planLine((plan, info) => {
    const column = plan.columns[copyIndexOf(info) * COLUMNS_PER_FORM + index];
    return column === undefined ? undefined : pick(column);
  });
}

/* Lines 7 and 8 of a column: unsupported with an interest gap in a column the copy uses (::lines-7-and-8::b01). */
export function interestLine(
  index: number,
  pick: (column: PlannedColumn) => number | undefined,
): Binding {
  return planLine((plan, info) => {
    const column = plan.columns[copyIndexOf(info) * COLUMNS_PER_FORM + index];
    if (column === undefined) return undefined;
    if (plan.interestGap !== undefined) return unsupported(plan.interestGap);
    const amount = pick(column);
    return amount === undefined ? undefined : roundDollars(amount);
  });
}

/* Column (c) and lines 9a and 10, first copy only: unsupported with an interest gap. */
export function totalLine(pick: (totals: Form8866Totals) => number | undefined): Binding {
  return firstCopyLine((plan) => {
    if (plan.interestGap !== undefined) return unsupported(plan.interestGap);
    return plan.totals === undefined ? undefined : pick(plan.totals);
  });
}

/* The "Year ended" heading of a column: a calendar year ends in month 12. */
export const DECEMBER = 12;

/*
 * The recomputation-year column (the form face, lines 1–4; "Enter the month and
 * year for the recomputation year listed at the top of this form",
 * ::identifying-number::b01): line 1 is Form 1040 line 15; the taxpayer states
 * lines 2 and 4. First copy only.
 */
export function recomputationYearLine(
  pick: (line1: number | undefined, plan: Form8866Plan) => Value | undefined,
): Binding {
  return firstCopyLine((plan, _, form) => pick(numberOrBlank(form["form-1040.line.15"]), plan));
}

export const recomputationAdjustment = (plan: Form8866Plan): number =>
  roundDollars(plan.value.recomputationYear.incomeAdjustment);
export const recomputationTax = (plan: Form8866Plan): number =>
  roundDollars(plan.value.recomputationYear.taxOnAdjustedIncome);
export const recomputationLine3 = (line1: number | undefined, plan: Form8866Plan) =>
  recomputationYearLine3(line1, recomputationAdjustment(plan));

/* "For the recomputation year beginning ..., and ending ..." (::specific-instructions::b01): the calendar year 2025. */
export const RECOMPUTATION_YEAR_BEGINNING = `01/01/${RECOMPUTATION_YEAR}`;
export const RECOMPUTATION_YEAR_ENDING = `12/31/${RECOMPUTATION_YEAR}`;

/*
 * Lines 9b–9d: the account, when interest is to be refunded and the fact names
 * one the form can print (::line-9a::b01, ::line-9b::b01, ::line-9d::b01;
 * federal/8697/deposit.ts). Blank otherwise: the refund comes by check, or Cade
 * asks again for an account whose numbers the instructions do not accept
 * (resolveInfo.ts).
 */
export function depositLine(pick: (deposit: UsableDeposit) => Value | undefined): Binding {
  return firstCopyLine((plan) => {
    if (plan.interestGap !== undefined) return unsupported(plan.interestGap);
    const deposit = depositOf(plan.value.refundDeposit);
    return plan.totals?.net.refund === undefined || typeof deposit === "string"
      ? undefined
      : pick(deposit);
  });
}

/*
 * "Enter your address only if you are filing this form separately"
 * (::specific-instructions::b01). The form files separately only with interest
 * to be refunded (::interest-to-be-refunded-to-you::b01).
 */
export function addressLine(pick: (info: Form8866FilingInfo) => string | undefined): Binding {
  return firstCopyLine((plan, info) => {
    if (plan.interestGap !== undefined) return unsupported(plan.interestGap);
    return plan.totals?.net.refund === undefined ? undefined : pick(info);
  });
}

const MORE_THAN_ONE_ENTITY =
  "More than one pass-through entity depreciated the property: item C takes an attached schedule (irs-8866-face-2025::sec::face-page-1::b01), and the engine writes no schedules.";
const NOT_AN_EIN = "The pass-through entity's employer identification number is not 9 digits.";

/* The 9 digits of a stated EIN, or undefined when it does not have 9. */
function einDigits(raw: string): EIN | undefined {
  try {
    return ein(raw);
  } catch {
    return undefined;
  }
}

/* Item C: the one entity that depreciated the property; blank for the taxpayer's own property. */
export const entityName: Binding = firstCopyLine((plan) => {
  const entities = plan.value.entities ?? [];
  if (entities.length > 1) return unsupported(MORE_THAN_ONE_ENTITY);
  return entities[0]?.name;
});

/* Item C's EIN, as 9 digits; the formatter prints the dash. */
export const entityEin: Binding = firstCopyLine((plan) => {
  const entities = plan.value.entities ?? [];
  if (entities.length > 1) return unsupported(MORE_THAN_ONE_ENTITY);
  if (entities.length === 0) return undefined;
  return einDigits(entities[0].ein) ?? unsupported(NOT_AN_EIN);
});
