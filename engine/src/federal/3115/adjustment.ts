/*
 * Part IV, the section 481(a) adjustment, and Schedule A, Part I, the change
 * in overall method that figures it (lines.ts holds the arithmetic).
 */

import type {
  AccountingMethodChangeFactValue,
  OverallMethod,
} from "../../facts/kinds/accountingMethodChange.js";
import { formatDollars, roundDollars } from "../../money.js";
import { changeOf, fromChange, onlyWhen, yesNo, type Bindings } from "./cells.js";
import type { Form3115FilingInfo } from "./filingInfo.js";
import { line26, scheduleALines, type ScheduleALines } from "./lines.js";
import type { Form3115 } from "./types.js";

/* Lines 26 to 29 are not completed for a change on a cut-off basis (face-part-iv::b01). */
const withAdjustment = (change: AccountingMethodChangeFactValue) => !change.cutOffBasis;

/* Line 27: Yes with an amount, No with none. */
const priorRemaining = (change: AccountingMethodChangeFactValue) =>
  change.priorAdjustmentRemaining === undefined ? undefined : change.priorAdjustmentRemaining !== 0;

const election = (change: AccountingMethodChangeFactValue) => change.fullAdjustmentElection;

function partIVBindings(): Bindings {
  return {
    // line-25::b03: "check both 'Yes' and 'No'" when one item is on a cut-off basis and another has an adjustment.
    "3.line.25_cut_off_basis_yes": fromChange(
      (change) => change.cutOffBasis || change.someItemsCutOff === true,
    ),
    "3.line.25_cut_off_basis_no": fromChange((change) => !change.cutOffBasis),
    "3.line.26_section_481a_adjustment": (_, info) => {
      const change = changeOf(info);
      if (!change) return undefined;
      const line = line26(change);
      return line.kind === "amount" ? line.amount : undefined;
    },
    ...yesNo(
      "3.line.27_remaining_prior_adjustment_yes",
      "3.line.27_remaining_prior_adjustment_no",
      onlyWhen(withAdjustment, priorRemaining),
    ),
    "3.line.27_remaining_prior_adjustment_amount": fromChange((change) =>
      withAdjustment(change) && priorRemaining(change)
        ? roundDollars(change.priorAdjustmentRemaining)
        : undefined,
    ),
    // line-28::b01: the 1-year period for an adjustment under $50,000, or for an eligible acquisition transaction.
    ...yesNo(
      "3.line.28_entire_adjustment_election_yes",
      "3.line.28_entire_adjustment_election_no",
      onlyWhen(withAdjustment, (change) =>
        election(change) === undefined ? undefined : election(change) !== "none",
      ),
    ),
    "3.line.28_de_minimis_election": fromChange(
      (change) => withAdjustment(change) && election(change) === "de_minimis",
    ),
    "3.line.28_eligible_acquisition_election": fromChange(
      (change) => withAdjustment(change) && election(change) === "eligible_acquisition",
    ),
    ...yesNo(
      "3.line.29_affiliated_transactions_yes",
      "3.line.29_affiliated_transactions_no",
      onlyWhen(withAdjustment, (change) => change.relatedPartyTransactions),
    ),
  };
}

/* Schedule A's lines of this copy; undefined with no Schedule A. */
function scheduleAOf(info: Form3115FilingInfo): ScheduleALines | undefined {
  const method = changeOf(info)?.overallMethod;
  return method ? scheduleALines(method) : undefined;
}

const scheduleALine =
  (pick: (lines: ScheduleALines) => number) => (_: unknown, info: Form3115FilingInfo) => {
    const lines = scheduleAOf(info);
    return lines ? pick(lines) : undefined;
  };

const methodBox = (which: "presentMethod" | "proposedMethod", method: OverallMethod) =>
  fromChange((change) =>
    change.overallMethod ? change.overallMethod[which] === method : undefined,
  );

/* The two DCNs of section 15.17 of Rev. Proc. 2022-14, by the proposed method they make. */
const SECTION_15_17_DCNS: ReadonlyArray<readonly [OverallMethod, string]> = [
  ["cash", "233"],
  ["hybrid", "259"],
];

/*
 * Line 5: "Check 'Yes' if the applicant is requesting a change to the overall
 * cash method or to a method in which a taxpayer uses an accrual method for
 * purchases and sales of inventories and uses the cash method for computing
 * all other items of income and expense under section 15.17 of Rev. Proc.
 * 2022-14 (DCNs 233 and 259)" (line-5-2::b01): Yes for an automatic change to
 * the cash method under DCN 233 or to that hybrid method under DCN 259; No for
 * any other change in overall method.
 */
function line5(change: AccountingMethodChangeFactValue): boolean | undefined {
  const method = change.overallMethod;
  if (!method) return undefined;
  const dcns = change.automatic ? (change.dcns ?? []) : [];
  return SECTION_15_17_DCNS.some(
    ([proposed, dcn]) => method.proposedMethod === proposed && dcns.includes(dcn),
  );
}

function scheduleABindings(): Bindings {
  return {
    "3.scheda_part1.1_present_method_cash": methodBox("presentMethod", "cash"),
    "3.scheda_part1.1_present_method_accrual": methodBox("presentMethod", "accrual"),
    "3.scheda_part1.1_present_method_hybrid": methodBox("presentMethod", "hybrid"),
    "3.scheda_part1.1_proposed_method_cash": methodBox("proposedMethod", "cash"),
    "3.scheda_part1.1_proposed_method_accrual": methodBox("proposedMethod", "accrual"),
    "3.scheda_part1.1_proposed_method_hybrid": methodBox("proposedMethod", "hybrid"),
    "3.scheda_part1.2a_income_accrued_not_received": scheduleALine((lines) => lines.line2a),
    "3.scheda_part1.2b_income_received_before_earned": scheduleALine((lines) => lines.line2b),
    "3.scheda_part1.2c_expenses_accrued_not_paid": scheduleALine((lines) => lines.line2c),
    "3.scheda_part1.2d_prepaid_expenses_deducted": scheduleALine((lines) => lines.line2d),
    "3.scheda_part1.2e_supplies_on_hand": scheduleALine((lines) => lines.line2e),
    "3.scheda_part1.2f_inventory_on_hand": scheduleALine((lines) => lines.line2f),
    "3.scheda_part1.2g_other_amounts_description": fromChange(
      (change) => change.overallMethod?.other?.description,
    ),
    "3.scheda_part1.2g_other_amounts": scheduleALine((lines) => lines.line2g),
    "3.scheda_part1.2h_net_section_481a_adjustment": scheduleALine((lines) => lines.line2h),
    ...yesNo(
      "3.scheda_part1.3_recurring_item_exception_yes",
      "3.scheda_part1.3_recurring_item_exception_no",
      (change) => change.overallMethod?.recurringItemException,
    ),
    ...yesNo(
      "3.scheda_part1.5_cash_method_change_yes",
      "3.scheda_part1.5_cash_method_change_no",
      line5,
    ),
  };
}

export const adjustmentBindings: Bindings = { ...partIVBindings(), ...scheduleABindings() };

/* Schedule A lines 2a to 2g: "If none, state 'None'" (face-part-i-2::b01). */
const noneOrDollars = (value: unknown) => (value === 0 ? "None" : formatDollars(value as number));

/* Lines 26 and 2h: "Indicate whether the adjustment is an increase (+) or a decrease (-) in income" (face-part-iv::b01). */
const signedDollars = (value: unknown) =>
  (value as number) > 0 ? `+${formatDollars(value as number)}` : formatDollars(value as number);

export const adjustmentFormatters: Partial<Record<keyof Form3115, (value: unknown) => string>> = {
  "3.line.26_section_481a_adjustment": signedDollars,
  "3.scheda_part1.2h_net_section_481a_adjustment": signedDollars,
  "3.scheda_part1.2a_income_accrued_not_received": noneOrDollars,
  "3.scheda_part1.2b_income_received_before_earned": noneOrDollars,
  "3.scheda_part1.2c_expenses_accrued_not_paid": noneOrDollars,
  "3.scheda_part1.2d_prepaid_expenses_deducted": noneOrDollars,
  "3.scheda_part1.2e_supplies_on_hand": noneOrDollars,
  "3.scheda_part1.2f_inventory_on_hand": noneOrDollars,
  "3.scheda_part1.2g_other_amounts": noneOrDollars,
};
