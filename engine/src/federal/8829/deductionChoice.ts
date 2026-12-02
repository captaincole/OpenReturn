/*
 * An owned home's mortgage interest and real estate taxes, and a casualty loss
 * of the home, go on different lines of Form 8829 by the return's deduction
 * choice (decisions.itemize_vs_standard). With the standard deduction, lines 16,
 * 17 and 29 take their whole business part
 * (irs-8829-inst-2025::sec::lines-9-10-and-11::b01). An itemizer puts the part
 * deductible as a personal expense on lines 9–11 (the Line 11 Worksheet for the
 * taxes) and the personal part on Schedule A, which then leaves out the business
 * part (lines-9-10-and-11::b03–b05, line-11-worksheet::b03). The engine does not
 * tie a Form 1098 or Schedule A's real estate taxes to the home, so the
 * itemizer's case is a gap.
 *
 * The answer reaches the business fact here, as Form 7205's decision does
 * (7205/declined.ts): the Form 8829 and Schedule C resolvers mark each home
 * office the choice holds.
 */

import type { HomeOfficeAnswers } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { casualtyAmount } from "./lines.js";

export const ITEMIZE_KEY = "decisions.itemize_vs_standard";

export const ITEMIZED_HOME_GAP =
  "The return itemizes: Form 8829 lines 9–11 take the part of the home's mortgage interest, real estate taxes and casualty loss deductible as a personal expense, and Schedule A lines 5b, 8a and 15 must leave out their business part (irs-8829-inst-2025::sec::lines-9-10-and-11::b03, b04, b05; line-11-worksheet::b03). The engine does not tie a Form 1098 or Schedule A's real estate taxes to the home.";

export const SCHEDULE_A_KEY = "decisions.scope.must_file_schedule_a";

/*
 * Federal takes the standard deduction, but Schedule A still files (California
 * itemizes from it). Lines 16 and 17 take the business part, so Schedule A must
 * leave it out: "If you itemize your deductions on Schedule A (Form 1040), only
 * include the personal part of your deductible mortgage interest on Schedule A
 * (Form 1040), line 8a or 8b" (irs-pub-587-2025::sec::expenses-deductible-without-regard-to-a::b02;
 * b04 says the same for the real estate taxes on line 5b). The engine's Schedule A
 * takes them in full, so the case is a gap, like the itemizer's.
 */
export const SCHEDULE_A_HOME_GAP =
  "Schedule A files although the return takes the standard deduction (decisions.scope.must_file_schedule_a; California itemizes from it). Schedule A lines 5b and 8a must leave out the business part of the home's real estate taxes and mortgage interest that Form 8829 lines 16 and 17 take (irs-pub-587-2025::sec::expenses-deductible-without-regard-to-a::b02, b04). The engine does not tie a Form 1098 or Schedule A's real estate taxes to the home.";

/* The home's amounts that line up by the deduction choice. */
function choiceMatters(office: HomeOfficeAnswers): boolean {
  const owner =
    office.ownsHome === true &&
    ((office.mortgageInterest ?? 0) > 0 || (office.realEstateTaxes ?? 0) > 0);
  return owner || casualtyAmount(office) > 0;
}

type WithHomeOffice = { value: { homeOfficeActual?: HomeOfficeAnswers } };

/* The hold for a deduction choice other than "standard with no Schedule A". */
function holdFor(
  choice: unknown,
  scheduleAFiles: boolean,
): HomeOfficeAnswers["deductionChoiceHold"] {
  if (choice === "itemized") return { kind: "gap", reason: ITEMIZED_HOME_GAP };
  if (choice === "standard" && scheduleAFiles) return { kind: "gap", reason: SCHEDULE_A_HOME_GAP };
  return { kind: "waits" };
}

/* The businesses, each home office the deduction choice holds marked with the hold. */
export function withDeductionChoiceHold<T extends WithHomeOffice>(
  businesses: T[],
  inputs: ResolverInputs,
): T[] {
  const choice = inputs.decisionByKey.get(ITEMIZE_KEY);
  const scheduleAFiles = inputs.decisionByKey.get(SCHEDULE_A_KEY) === true;
  if (choice === "standard" && !scheduleAFiles) return businesses;
  const deductionChoiceHold = holdFor(choice, scheduleAFiles);
  return businesses.map((business) => {
    const office = business.value.homeOfficeActual;
    if (!office || !choiceMatters(office)) return business;
    return {
      ...business,
      value: { ...business.value, homeOfficeActual: { ...office, deductionChoiceHold } },
    };
  });
}

/* True when a home office waits on the deduction choice. */
export function waitsOnDeductionChoice(businesses: readonly WithHomeOffice[]): boolean {
  return businesses.some(
    (business) => business.value.homeOfficeActual?.deductionChoiceHold?.kind === "waits",
  );
}
