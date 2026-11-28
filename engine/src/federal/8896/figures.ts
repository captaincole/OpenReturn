/*
 * Form 8896 from the low sulfur diesel facts (facts/kinds/lowSulfurDiesel.ts):
 * lines 1 to 6 of the taxpayer's own facility, and the business deduction that
 * line 6 lowers (section 280C(d); facts/kinds/activitiesOnReturn.ts). Line 6
 * is also the facility's Form 3800 line 1m source (form3800.ts). This file
 * reads only facts, so the facts layer can call it.
 */

import type { BusinessCreditReduction } from "../../facts/kinds/activitiesOnReturn.js";
import { statedBusinessesOnReturn, type BusinessFactValue } from "../../facts/kinds/business.js";
import {
  readLowSulfurDieselFacts,
  type LowSulfurDieselFact,
} from "../../facts/kinds/lowSulfurDiesel.js";
import { roundDollars } from "../../money.js";
import { ownCreditLines, SMALL_REFINER_RUNS_LIMIT, type OwnCreditLines } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

export interface LowSulfurDieselFigures {
  /* The claimed facts on this return (not elected out), in the order recorded. */
  factKeys: string[];
  /* The facility of lines 1 to 6, with its business; undefined with none, or with a gap. */
  facility?: { fact: LowSulfurDieselFact; business: BusinessFactValue };
  /* The facility is not a small business refiner's, or has no IRS certification: no credit. */
  ineligible: boolean;
  /* Lines 1 to 6; undefined with no eligible facility, or with a gap. */
  lines?: OwnCreditLines;
  /* Why the engine cannot figure lines 1 to 6. */
  gap?: string;
  /* Facts whose shape is wrong: Cade records them again. */
  malformedKeys: string[];
}

/*
 * One Form 8896 figures one facility: line 3 is "the qualified costs ... for
 * the facility that produced the fuel reported on line 1"
 * (irs-8896-form-2025::sec::form-8896-rev-12-2019-page-2::b01), and the limit
 * is "with respect to any facility" (usc-26-2025::sec::s45h::b).
 */
export const MORE_THAN_ONE_FACILITY_GAP =
  "The return states more than one low sulfur diesel facility. Line 3 is the qualified costs limitation of the one facility that produced the fuel on line 1 (irs-8896-form-2025::sec::form-8896-rev-12-2019-page-2::b01), so each facility needs its own lines 1 to 6, and the engine figures one.";

const NOT_A_BUSINESS_GAP = (fact: LowSulfurDieselFact) =>
  `The low sulfur diesel facility ${fact.key} names ${fact.value.businessKey}, which is not a Schedule C business on this return: the credit lowers that business's deductions (irs-8896-form-2025::sec::qualified-costs::b02).`;

const lineName = (fact: LowSulfurDieselFact) =>
  fact.value.deductionReducedOn === "otherExpenses"
    ? `other expense "${fact.value.otherExpense}"`
    : fact.value.deductionReducedOn;

/* The stated amount of the deduction the credit lowers. */
function statedDeduction(fact: LowSulfurDieselFact, business: BusinessFactValue): number {
  const { deductionReducedOn, otherExpense } = fact.value;
  if (deductionReducedOn === "otherExpenses") {
    const entry = (business.otherExpenses ?? []).find((each) => each.description === otherExpense);
    return entry?.amount ?? 0;
  }
  return business.expenses?.[deductionReducedOn] ?? 0;
}

/* Why line 6 cannot come off the named deduction; undefined when it can. */
function deductionGap(fact: LowSulfurDieselFact, business: BusinessFactValue, line6: number) {
  const stated = roundDollars(statedDeduction(fact, business));
  if (line6 <= stated) return undefined;
  return `The low sulfur diesel credit of ${fact.value.businessKey} ($${line6}) is more than its stated ${lineName(fact)} ($${stated}), the deduction the credit lowers (section 280C(d); irs-8896-form-2025::sec::qualified-costs::b02).`;
}

/*
 * The small business refiner tests that the form's lines do not hold: "a
 * refiner is not a small business refiner for a tax year if more than 1,500
 * individuals are engaged in the refinery operations"
 * (irs-8896-form-2025::sec::small-business-refiner::b01), and the IRS
 * certification "must" be obtained (qualified-costs::b01; section 45H(e)(1):
 * "No credit shall be allowed unless"), and the 2002 runs "did not exceed
 * 205,000 barrels" (small-business-refiner::b01; lines.ts).
 */
const isEligible = (fact: LowSulfurDieselFact) =>
  fact.value.certifiedByIrs &&
  !fact.value.moreThan1500RefineryEmployees &&
  fact.value.averageDailyRefineryRuns2002 <= SMALL_REFINER_RUNS_LIMIT;

const claimed = (fact: LowSulfurDieselFact) => fact.value.electNotToClaim !== true;

/*
 * The figures of the return. A facility of a spouse's business on a separate
 * return is not on this return, like the business.
 */
export function lowSulfurDieselFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): LowSulfurDieselFigures {
  const { facilities, malformedKeys } = readLowSulfurDieselFacts(facts);
  const { businesses, spouseKeys } = statedBusinessesOnReturn(facts, joint);
  const onReturn = facilities.filter(
    (fact) => claimed(fact) && !spouseKeys.includes(fact.value.businessKey),
  );
  const base = { factKeys: onReturn.map((fact) => fact.key), ineligible: false, malformedKeys };
  if (onReturn.length === 0) return base;
  if (onReturn.length > 1) return { ...base, gap: MORE_THAN_ONE_FACILITY_GAP };
  const fact = onReturn[0]!;
  const business = businesses.find((each) => each.key === fact.value.businessKey)?.value;
  if (business === undefined) return { ...base, gap: NOT_A_BUSINESS_GAP(fact) };
  if (!isEligible(fact)) return { ...base, ineligible: true };
  const lines = ownCreditLines(fact.value);
  const gap = deductionGap(fact, business, lines.line6);
  if (gap !== undefined) return { ...base, gap };
  return { ...base, facility: { fact, business }, lines };
}

/*
 * The deduction of the refinery's business, less line 6: "The deductions
 * otherwise allowed under this chapter for the taxable year shall be reduced
 * by the amount of the credit determined for the taxable year under section
 * 45H(a)" (usc-26-2025::sec::s280c::d). By business key; empty while Form 8896
 * has a gap, with no eligible facility, or when the refiner elects not to take
 * the credit (45H(g)). A credit from a K-1 (line 7) is not taken off: the
 * entity's own deduction carries it.
 *
 * DECISION (2026-11-27, by the author): line 6 lowers the one Schedule C
 * deduction the fact names. Text A, the form: "your deductions will be reduced
 * by the amount of your credit. For details, see section 280C(d)"
 * (irs-8896-form-2025::sec::qualified-costs::b02). Text B, section 280C(d):
 * "The deductions otherwise allowed under this chapter for the taxable year"
 * (usc-26-2025::sec::s280c::d). Neither names a deduction, and the engine
 * takes the credit off the refinery business's line the refiner names, so the
 * reduction stays on the business that earned the credit and on one line.
 */
export function lowSulfurDieselReductions(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, BusinessCreditReduction[]> {
  const figures = lowSulfurDieselFigures(facts, joint);
  const out = new Map<string, BusinessCreditReduction[]>();
  if (figures.lines === undefined || figures.facility === undefined) return out;
  const { businessKey, deductionReducedOn, otherExpense } = figures.facility.fact.value;
  const amount = figures.lines.line6;
  if (amount === 0) return out;
  const reduction: BusinessCreditReduction =
    deductionReducedOn === "otherExpenses"
      ? { otherExpense: otherExpense ?? "", amount }
      : { line: deductionReducedOn, amount };
  out.set(businessKey, [reduction]);
  return out;
}
