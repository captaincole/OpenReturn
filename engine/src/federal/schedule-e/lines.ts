/*
 * Part I lines 3–21, one set per column. Hand-written (MANUAL EDIT): the
 * bindings spread partIColumnBindings for columns A–C.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import type { RentalFactValue } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { methodChangeGapOf } from "../3115/receivers.js";
import { propertiesOnCopy, propertyInCopy } from "./columns.js";
import type { PropertyColumn, ScheduleEFilingInfo } from "./filingInfo.js";
import {
  buildingDeductionGap,
  expense,
  EXPENSE_LINES,
  expenseResult,
  incomeOrLoss,
  INTEREST_KEYS,
  interestHeld,
  interestLimitGap,
  personalUseGap,
  rentalDepreciationGap,
  rentalLine21Gap,
  rents,
  totalExpenses,
} from "./rentalLines.js";
import type { ScheduleE } from "./types.js";

// The fact-only lines, for the forms that import them from here.
export {
  deductionChoiceNeeded,
  expense,
  expenseResult,
  interestLimitGap,
  line21Amount,
  line21OfProperty,
  netIncomeOrLoss,
  personalUseGap,
  personalUseUnknown,
  rentalAtRiskGap,
  rentalDepreciationGap,
  rentalLine21Gap,
  rents,
  rentsUnstated,
  royalties,
  totalExpenses,
} from "./rentalLines.js";

type Fn = (f: FormAccessor<ScheduleE>, info: ScheduleEFilingInfo) => unknown;
export type PartIBindings = Partial<{
  [K in keyof ScheduleE]: BindingFn<ScheduleE, ScheduleEFilingInfo, K>;
}>;

/* Line 19's list entry for last year's carryover that a home's limit allows (personalUse.ts). */
export const CARRYOVER_DESCRIPTION = "Section 280A carryover (Pub. 527 Worksheet 5-1)";

/* What line 19 holds for a property: its other expenses, and an allowed carryover. */
function line19Parts(property: RentalFactValue): Array<string | undefined> {
  const stated = (property.expenses?.other ?? 0) > 0 ? [property.expenses?.otherDescription] : [];
  const result = expenseResult(property);
  const carried =
    result.kind === "lines" && result.carriedIn.operating > 0 ? [CARRYOVER_DESCRIPTION] : [];
  return [...stated, ...carried];
}

// One "Other (list)" box serves all three columns of this copy; several are labeled by column.
export function otherExpenseDescription(info: ScheduleEFilingInfo) {
  const others = propertiesOnCopy(info)
    .map((property) => ({ column: property.column, parts: line19Parts(property.value) }))
    .filter((entry) => entry.parts.length > 0);
  if (others.length === 0) return undefined;
  if (others.some((entry) => entry.parts.some((part) => !part))) return undefined;
  const text = (entry: (typeof others)[number]) => entry.parts.join(", ");
  if (others.length === 1) return text(others[0]);
  return others.map((entry) => `${entry.column.toUpperCase()}: ${text(entry)}`).join("; ");
}

/* Lines 3–21 for one column; an empty column stays blank. */
export function partIColumnBindings(column: PropertyColumn): PartIBindings {
  const amount =
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (_, info) => {
      const property = propertyInCopy(info, column)?.value;
      return property ? line(property) : undefined;
    };
  // MANUAL EDIT: a Form 4562 case the engine does not handle makes lines 18, 20 and 21 unsupported; a Form 6198 case, line 21.
  const withGap =
    (gapOf: (property: RentalFactValue) => string | undefined) =>
    (line: (property: RentalFactValue) => number | undefined): Fn =>
    (form, info) => {
      const property = propertyInCopy(info, column)?.value;
      const gap = property ? gapOf(property) : undefined;
      return gap ? unsupported(gap) : amount(line)(form, info);
    };
  const afterDepreciation = withGap(
    (property) =>
      rentalDepreciationGap(property) ?? personalUseGap(property) ?? interestLimitGap(property),
  );
  const expenseLine = withGap(personalUseGap);
  // MANUAL EDIT: Form 8990's limit holds lines 12 and 13 (federal/8990/reduction.ts).
  const interestLine = withGap(
    (property) => personalUseGap(property) ?? interestLimitGap(property),
  );
  const out: Record<string, Fn> = {
    [`0.line.3_rents_received_${column}`]: amount(rents),
    [`0.line.4_royalties_received_${column}`]: amount((property) =>
      roundDollars(property.royaltiesReceived),
    ),
    [`0.line.20_total_expenses_${column}`]: afterDepreciation(totalExpenses),
    [`0.line.21_income_or_loss_${column}`]: withGap(rentalLine21Gap)(incomeOrLoss),
  };
  for (const [line, key] of EXPENSE_LINES) {
    const read = (property: RentalFactValue) => expense(property, key);
    // MANUAL EDIT: line 19 holds the Form 7205 deduction; a gap placing it stops the line too.
    out[`0.line.${line}_${column}`] =
      key === "depreciationOrDepletion"
        ? afterDepreciation(read)
        : key === "other"
          ? // MANUAL EDIT: a Form 3115 change holds line 19 (federal/3115/receivers.ts).
            withGap(
              (property) =>
                methodChangeGapOf(property.methodChangeHold) ??
                buildingDeductionGap(property) ??
                personalUseGap(property),
            )((property) => (property.methodChangeHold ? undefined : read(property)))
          : INTEREST_KEYS.includes(key)
            ? interestLine((property) => (interestHeld(property) ? undefined : read(property)))
            : expenseLine(read);
  }
  return out as PartIBindings;
}
