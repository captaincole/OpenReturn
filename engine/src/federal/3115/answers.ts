/*
 * The answers a change still lacks: the questions the form asks only in
 * some cases. A change with one is a missing input of Form 3115
 * (resolveInfo.ts), so Cade asks again, and its adjustment waits.
 */

import type { AccountingMethodChangeFactValue } from "../../facts/kinds/accountingMethodChange.js";
import { dcnGaps } from "./dcns.js";
import { changesWithinLifo, line26, partTwoInventories, yearOfChangeAmounts } from "./lines.js";
import { asksReceiptsForTest, smallBusinessGaps } from "./smallBusiness.js";

/* Lines 19a and 19b: the gross receipts of 3 tax years, or 4 for a long-term contract (lines-19a-and-19b::b01). */
const GROSS_RECEIPTS_YEARS = 3;
const LONG_TERM_CONTRACT_YEARS = 4;

const isMissing = (value: unknown) => value === undefined;

/* Part I (automatic) or Part III (non-automatic). */
function requestGaps(change: AccountingMethodChangeFactValue): string[] {
  if (change.automatic) {
    const named = (change.dcns ?? []).length > 0 || change.otherAutomaticChange !== undefined;
    return [
      ...(named ? [] : ["line 1: a DCN or the other automatic change"]),
      ...(isMissing(change.eligibilityRulesRestrict) ? ["line 2"] : []),
      ...(isMissing(change.allInformationProvided) ? ["line 3"] : []),
    ];
  }
  return [
    ...(isMissing(change.changeType) ? ["the type of change"] : []),
    ...(change.changeType === "other" && !change.otherChangeDescription
      ? ["the type of change, Other (specify)"]
      : []),
    ...(isMissing(change.describedAsAutomatic) ? ["line 20"] : []),
    ...(isMissing(change.userFee) ? ["line 24a"] : []),
  ];
}

/* Lines 6b to 6d after a Yes on 6a, 8b to 8d after a Yes on 8a, and the 120-day date of line 7b. */
function examinationGaps(change: AccountingMethodChangeFactValue): string[] {
  const exam = change.underExamination
    ? [change.issueUnderConsideration, change.examiningAgent, change.copyToExaminingAgent]
    : [];
  const appeals = change.beforeAppealsOrCourt
    ? [change.issueBeforeAppeals, change.appealsContact, change.copyToAppeals]
    : [];
  const window = (change.auditProtectionCategories ?? []).includes("120_day_window")
    ? [change.examinationEndedOn]
    : [];
  return [
    ...(exam.some(isMissing) ? ["lines 6b to 6d"] : []),
    ...(appeals.some(isMissing) ? ["lines 8b to 8d"] : []),
    ...(window.some(isMissing) ? ["line 7b, the date the examination ended"] : []),
  ];
}

const isPositive = (change: AccountingMethodChangeFactValue) => {
  const line = line26(change);
  return line.kind === "amount" && line.amount > 0;
};

/*
 * Line 28: the eligible acquisition transaction election is "for all positive
 * section 481(a) adjustments for the year of change" (irs-3115-inst-2025::sec::line-28::b01).
 * When one change of the year makes it, a change with a positive adjustment
 * that states another answer conflicts with it, so line 28 is asked again.
 */
function acquisitionElectionGap(
  change: AccountingMethodChangeFactValue,
  changesOfYear: ReadonlyArray<AccountingMethodChangeFactValue>,
): string[] {
  const elected = (each: AccountingMethodChangeFactValue) =>
    !each.cutOffBasis && each.fullAdjustmentElection === "eligible_acquisition";
  const conflicts =
    !change.cutOffBasis &&
    isPositive(change) &&
    change.fullAdjustmentElection !== undefined &&
    !elected(change) &&
    changesOfYear.some(elected);
  return conflicts
    ? [
        "line 28: another change of 2025 makes the eligible acquisition election, which covers every positive adjustment",
      ]
    : [];
}

/* Part IV, lines 26 to 29, unless the change is on a cut-off basis. */
function adjustmentGaps(
  change: AccountingMethodChangeFactValue,
  changesOfYear: ReadonlyArray<AccountingMethodChangeFactValue>,
): string[] {
  if (change.cutOffBasis) return [];
  const line = line26(change);
  const amounts = yearOfChangeAmounts(change);
  return [
    ...(line.kind === "open" ? [`line 26: ${line.reason}`] : []),
    ...(line.kind !== "open" && amounts.kind === "open" ? [`line 28: ${amounts.reason}`] : []),
    ...acquisitionElectionGap(change, changesOfYear),
    ...(isMissing(change.priorAdjustmentRemaining) ? ["line 27"] : []),
    ...(isMissing(change.fullAdjustmentElection) ? ["line 28"] : []),
    ...(isMissing(change.relatedPartyTransactions) ? ["line 29"] : []),
  ];
}

/*
 * Line 19a for a change to the overall cash or an overall accrual method,
 * or for property subject to section 263A, a long-term contract or
 * inventories; 19b too for a long-term contract (irs-3115-face-2025::sec::face-part-ii-3::b03).
 */
function grossReceiptsGaps(change: AccountingMethodChangeFactValue): string[] {
  const asked =
    asksReceiptsForTest(change) ||
    change.overallMethod !== undefined ||
    change.inventories !== undefined ||
    change.costAllocation !== undefined ||
    change.longTermContracts !== undefined;
  const years = change.longTermContracts ? LONG_TERM_CONTRACT_YEARS : GROSS_RECEIPTS_YEARS;
  return asked && (change.grossReceipts ?? []).length < years ? ["lines 19a and 19b"] : [];
}

/* The answers each schedule asks only after another answer. */
function scheduleGaps(change: AccountingMethodChangeFactValue): string[] {
  const { longTermContracts } = change;
  const inventories = partTwoInventories(change);
  const contracts = longTermContracts
    ? [
        longTermContracts.areLongTermContracts ? longTermContracts.allQualifyForExemption : true,
        longTermContracts.percentageOfCompletionCostToCost
          ? longTermContracts.simplifiedCostToCost
          : longTermContracts.exemptContractPercentageOfCompletion,
      ]
    : [];
  const inventory263A =
    inventories?.subjectToSection263A === true &&
    isMissing(inventories.presentMethodCompliesWith263A);
  // "Applicants requesting to change their accounting method for any property ... subject to section 263A or any long-term contracts as described in section 460 must complete this schedule" (part-iii-method-of-cost-allocation::b01; line-3-4::b01).
  const partThree =
    longTermContracts?.areLongTermContracts === true || inventories?.subjectToSection263A === true;
  return [
    ...(contracts.some(isMissing) ? ["Schedule D lines 2b, 2d or 2e"] : []),
    ...(partThree && !change.costAllocation ? ["Schedule D, Part III"] : []),
    ...(inventory263A ? ["Schedule D line 3b"] : []),
    ...(changesWithinLifo(change.inventories)
      ? [
          "Schedule D, Part II: a change within the LIFO method uses Schedule C, not Part II (part-ii-change-in-valuing-inventories-including::b01); state it without Part II, its adjustment on line 26",
        ]
      : []),
    // "All applicants requesting to change their accounting method for depreciation or amortization must complete Schedule E" (schedule-e-change-in-depreciation::b01).
    ...(change.changeType === "depreciation" && !change.depreciation ? ["Schedule E"] : []),
  ];
}

/*
 * Every answer the change still lacks, by the line that asks it; empty when
 * the form can be filled. `changesOfYear` is every change of the return
 * (with this one), for the answers one change gives for all.
 */
export function missingAnswers(
  change: AccountingMethodChangeFactValue,
  changesOfYear: ReadonlyArray<AccountingMethodChangeFactValue> = [change],
): string[] {
  const gaps = [
    ...requestGaps(change),
    ...dcnGaps(change),
    ...examinationGaps(change),
    ...adjustmentGaps(change, changesOfYear),
    ...grossReceiptsGaps(change),
    ...smallBusinessGaps(change),
    ...scheduleGaps(change),
  ];
  return [...new Set(gaps)];
}
