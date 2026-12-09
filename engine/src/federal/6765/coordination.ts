/*
 * Form 6765 coordination with section 174/174A/59(e) capitalized research costs
 * (Form 4562 line 42) and Form 5884 work opportunity credit wages.
 *
 * - Without the section 280C(c)(2) reduced credit election, section 280C(c)(1)
 *   reduces domestic research or experimental expenditures "otherwise taken into
 *   account as a deduction or charged to capital account" by the credit. When
 *   the business has 2025 capitalized research costs on Form 4562 line 42, the
 *   engine cannot reduce Schedule C expenses instead (6765-F1), so line 28 is a
 *   gap and Schedule C placement is withheld.
 * - Section 41(b)(2)(D)(iii) and the line 42 instruction exclude any wages
 *   taken into account for the Form 5884 work opportunity credit from Form 6765
 *   QRE wages. When Form 5884 qualified wages and Form 6765 QRE wages together
 *   exceed Schedule C line 26 wages on the research business, line 28 is a gap
 *   and Schedule C placement is withheld (6765-F11).
 *
 * This file reads only facts and pure line/figure modules (never
 * activitiesOnReturn.ts) to keep the import graph acyclic.
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import { readResearchCreditFact } from "../../facts/kinds/researchCredit.js";
import { readWorkOpportunityEmployees } from "../../facts/kinds/workOpportunity.js";
import { roundDollars, sum } from "../../money.js";
import { beginsIn2025, normalizedCodeSection } from "../4562/amortization.js";
import { qualifiedFirstYearWages, qualifiedSecondYearWages } from "../5884/lines.js";
import { deductionReductionOf } from "./figures.js";
import { paidByCategory } from "./qualifiedExpenses.js";

type FactRow = { key: string; value: unknown; category: string };

/* Section 174 (including 174(a)/(b)), section 174A (including 174A(c)), or section 59(e). */
const isResearchAmortizedSection = (codeSection: string): boolean =>
  /^(?:174(?:$|[A-Z])|59E)/.test(normalizedCodeSection(codeSection));

/*
 * Why line 28 cannot be placed on Schedule C when the business also has 2025
 * section 174, 174A, or 59(e) capitalized research expenditures without a
 * reduced credit election; undefined otherwise.
 */
export function capitalizedResearchReductionGap(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): string | undefined {
  const research = readResearchCreditFact(facts).fact?.value;
  if (research === undefined || research.reducedCreditElection) return undefined;
  if (deductionReductionOf(research) === undefined) return undefined;
  const business = statedBusinessesOnReturn(facts, joint).businesses.find(
    (each) => each.key === research.businessKey,
  );
  if (business === undefined) return undefined;
  const hasCapitalized2025Research = (business.value.depreciation?.amortizedCosts ?? []).some(
    (cost) => cost.amount > 0 && beginsIn2025(cost) && isResearchAmortizedSection(cost.codeSection),
  );
  if (!hasCapitalized2025Research) return undefined;
  return `Without the reduced credit election, section 280C(c)(1) reduces domestic research or experimental expenditures charged to a capital account (2025 section 174, 174A, or 59(e) costs on Form 4562 line 42) by the credit (irs-6765-inst-2025::sec::item-a-section-280c-election::b01; usc-26-2025::sec::s280c::c-1), and the engine does not reduce capitalized amortization basis.`;
}

/*
 * Why Form 6765 cannot take its QRE wages as stated next to Form 5884
 * qualified wages on the same business; undefined when no overlap is shown.
 */
export function wotcAndResearchOverlapGap(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): string | undefined {
  const research = readResearchCreditFact(facts).fact?.value;
  if (research === undefined) return undefined;
  const business = statedBusinessesOnReturn(facts, joint).businesses.find(
    (each) => each.key === research.businessKey,
  );
  if (business === undefined) return undefined;
  const wotcWages = sum(
    ...readWorkOpportunityEmployees(facts)
      .employees.filter(({ value }) => value.activityKey === research.businessKey)
      .map(({ value }) => sum(qualifiedFirstYearWages(value), qualifiedSecondYearWages(value))),
  );
  const researchWages = paidByCategory(research.expenses, research.businessComponents).wages;
  const statedWages = sum(business.value.expenses?.wages);
  if (wotcWages > 0 && researchWages > 0 && wotcWages + researchWages > statedWages) {
    return `The business's Schedule C line 26 (wages) ($${roundDollars(statedWages)}) is less than its work opportunity credit qualified wages (Form 5884, $${roundDollars(wotcWages)}) and its research credit wages (Form 6765, $${roundDollars(researchWages)}) together, so some of the same wages are in both. "The term 'wages' shall not include any amount taken into account in determining the work opportunity credit under section 51(a)" (usc-26-2025::sec::s41::b-2-D; irs-6765-inst-2025::sec::line-42::b01): state the research wages without the wages used for the work opportunity credit.`;
  }
  return undefined;
}
