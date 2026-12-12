/*
 * One owner's home offices by both methods: a simplified office on one
 * business and a Form 8829 office on another. Each Form 8829 office then
 * answers inSimplifiedMethodHome.
 *
 * "If you conduct more than one business that qualifies for this deduction in
 * your home, your election to use the simplified method applies to all your
 * qualified business uses of your home" (irs-1040sc-inst-2025::sec::line-30::b03;
 * irs-pub-587-2025::sec::electing-the-simplified-method::b01 says "of that
 * home"). "If you have a business use of another home, you can't use the
 * simplified method for that home. You can use the Form 8829 to claim expenses
 * for business use of the other home" (line-30::b01). Spouses each make their
 * own election (line-30::b02), so the owner is the person.
 *
 * DECISION (2026-12-11, by the author, facts-8): an office stated by Form 8829
 * that is in the home of the same owner's simplified office takes the
 * simplified method, from its own answers: its square feet, used the same all
 * year, its gross income answer and its daycare hours. The Form 8829 answers
 * hold one area for the year and no change of area, so the area counts as
 * used all year (Simplified Method Worksheet line 2,
 * irs-1040sc-inst-2025::sec::line-2-3::b06). The 300 square feet cap then
 * covers both offices (line-30::b03). An office in another home keeps Form 8829.
 */

import type { BusinessFactValue } from "./business.js";
import type { HomeOfficeAnswers } from "./homeOffice.js";

const ownerOfBusiness = (business: BusinessFactValue) => business.owner ?? "taxpayer";

/* Whether the owner of this business has a business with a simplified office. */
function ownerHasSimplifiedOffice(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): boolean {
  return onReturn.some(
    (other) =>
      other !== business &&
      other.homeOffice !== undefined &&
      ownerOfBusiness(other) === ownerOfBusiness(business),
  );
}

/* Whether this business's Form 8829 office still has to say whether it is in the simplified office's home. */
export function simplifiedHomeAnswerOpen(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): boolean {
  return (
    business.homeOfficeActual !== undefined &&
    business.homeOfficeActual.inSimplifiedMethodHome === undefined &&
    ownerHasSimplifiedOffice(business, onReturn)
  );
}

/* Whether any office of this business's owner waits on that answer (line 30 of each of them waits). */
export function ownerWaitsOnSimplifiedHome(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): boolean {
  return [business, ...onReturn].some(
    (each) =>
      ownerOfBusiness(each) === ownerOfBusiness(business) &&
      simplifiedHomeAnswerOpen(each, onReturn),
  );
}

/* The Form 8829 office as a simplified office (facts-8). */
function asSimplified(office: HomeOfficeAnswers): BusinessFactValue["homeOffice"] {
  return {
    homeSquareFeet: office.homeSquareFeet,
    businessSquareFeet: office.businessSquareFeet,
    sameAreaAllYear: true,
    allGrossIncomeFromHome: office.allGrossIncomeFromHome,
    daycare: office.daycare,
  };
}

/* The businesses, with each Form 8829 office in the owner's simplified home moved to the simplified method. */
export function withSimplifiedHomeElection<T extends { value: BusinessFactValue }>(
  businesses: readonly T[],
): T[] {
  const values = businesses.map((business) => business.value);
  return businesses.map((business) => {
    const office = business.value.homeOfficeActual;
    if (office?.inSimplifiedMethodHome !== true) return business;
    if (!ownerHasSimplifiedOffice(business.value, values)) return business;
    const value = {
      ...business.value,
      homeOfficeActual: undefined,
      homeOffice: asSimplified(office),
    };
    return { ...business, value };
  });
}
