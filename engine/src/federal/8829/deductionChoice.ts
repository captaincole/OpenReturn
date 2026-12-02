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

/* The home's amounts that line up by the deduction choice. */
function choiceMatters(office: HomeOfficeAnswers): boolean {
  const owner =
    office.ownsHome === true &&
    ((office.mortgageInterest ?? 0) > 0 || (office.realEstateTaxes ?? 0) > 0);
  return owner || casualtyAmount(office) > 0;
}

type WithHomeOffice = { value: { homeOfficeActual?: HomeOfficeAnswers } };

/* The businesses, each home office the deduction choice holds marked with the hold. */
export function withDeductionChoiceHold<T extends WithHomeOffice>(
  businesses: T[],
  inputs: ResolverInputs,
): T[] {
  const choice = inputs.decisionByKey.get(ITEMIZE_KEY);
  if (choice === "standard") return businesses;
  return businesses.map((business) => {
    const office = business.value.homeOfficeActual;
    if (!office || !choiceMatters(office)) return business;
    const deductionChoiceHold =
      choice === "itemized"
        ? { kind: "gap" as const, reason: ITEMIZED_HOME_GAP }
        : { kind: "waits" as const };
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
