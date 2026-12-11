/*
 * Adjusted taxable income (line 22) from the facts, before any form is
 * evaluated, so the limit can lower a business's interest without a circle:
 * Schedule C, then Form 1040, read the lowered interest, and Form 8990 reads
 * Form 1040.
 *
 * Line 22 is tentative taxable income with the additions of lines 7 to 16 and
 * the reductions of lines 17 to 21. Tentative taxable income is "computed as
 * though all of the business interest expense is otherwise allowable"
 * (irs-8990-inst-2025::sec::line-6::b01) and "without regard to any disallowed
 * business interest expense carryforwards" (cfr-26-2025::sec::s1.163(j)-1::b-43-i).
 * Lines 7 and 17 take every item not allocable to a trade or business back out,
 * line 8 adds the business interest back, lines 9 to 11 the net operating loss,
 * the QBI deduction and the depreciation, amortization and depletion, lines 12
 * and 19 the pass-through items, lines 14 and 15 add the pass-throughs' excess
 * taxable income, and lines 18 and 20 take out business interest income and
 * floor plan interest. What is left is each business's income before interest
 * and depreciation, the business's own deductions at the return level (the
 * self-employment tax deduction, which section 164(f)(2) treats as
 * attributable to a trade or business, usc-26-2025::sec::s164::f), and the
 * excess taxable income. That is what this module adds up.
 *
 * Only that deduction depends on the interest, so it is figured on the
 * tentative profit, as Schedule SE would figure it with all of the interest
 * deducted. The cases this sum cannot settle are a gap with its reason.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import {
  partOf,
  type BusinessInterestLimitFactValue,
} from "../../facts/kinds/businessInterestLimit.js";
import { isW2FactKey, type W2FactValue } from "../../facts/kinds/wages.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { ssnOf } from "../../values.js";
import { line44 } from "../4562/lines.js";
import { line13Depreciation } from "../schedule-c/attachments.js";
import { profitBeforeLossRules } from "../schedule-c/lines.js";
import { MIN_NET_EARNINGS, netEarnings } from "../schedule-se/lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* Schedule SE lines 7, 10, 11 and 13 (irs-1040sse-inst-2025; the form's printed amounts). */
export const SOCIAL_SECURITY_WAGE_BASE = 176_100;
export const SOCIAL_SECURITY_RATE = 0.124;
export const MEDICARE_RATE = 0.029;
export const DEDUCTIBLE_SHARE = 0.5;

/* The form an activity under the limit is reported on: Schedule C, E or F, or Form 4835. */
export type ActivityKind = "business" | "rental" | "farm" | "farmRental";

/* One activity under the limit as line 22 sees it, before the limit. */
export interface BusinessPart {
  kind: ActivityKind;
  key: string;
  /* Its net profit with all of the interest deducted (Schedule C line 29 less line 30, Schedule E line 21, Schedule F line 34, Form 4835 line 32). */
  tentativeProfit: number;
  /* The interest lines (Schedule C 16a and 16b, Schedule E 12 and 13, Schedule F 21a and 21b, Form 4835 19a and 19b), rounded as printed. */
  mortgageInterest: number;
  otherInterest: number;
  /* The floor plan financing interest in line 16b (line 4). */
  floorPlanInterest: number;
  /* Line 11: lines 12 and 13 and the Part V amortization. */
  depreciationAmortizationDepletion: number;
  /* The business interest income in line 6 (line 18, line 23). */
  businessInterestIncome: number;
  /* Its net earnings on Schedule SE line 3 before the 92.35%: the profit, less a farm's CRP payments (line 1b); 0 for a rental. */
  selfEmploymentEarnings: number;
}

export type Figure<T> =
  { kind: "known"; value: T } | { kind: "waits" } | { kind: "gap"; reason: string };

const gap = (reason: string): { kind: "gap"; reason: string } => ({ kind: "gap", reason });

/* Why line 22 cannot be summed from this business, or undefined. */
function businessGap(
  business: BusinessFactValue,
  answers: BusinessInterestLimitFactValue,
  key: string,
) {
  const name = business.name ?? key;
  if ((business.owner ?? "taxpayer") === "spouse")
    return `${name} is the spouse's business: line 22 refigures one Schedule SE, the taxpayer's, on the tentative profits (tentativeSelfEmploymentDeduction), so it cannot take the spouse's own self-employment tax deduction.`;
  if (business.materiallyParticipated !== true || business.allInvestmentAtRisk === false)
    return `${name}: tentative taxable income applies the passive and at-risk limits first (irs-8990-inst-2025::sec::line-6::b01), which line 22 does not model for a business that is passive or not all at risk.`;
  if (business.homeOfficeActual !== undefined)
    return `${name}: the depreciation in a home office by actual expenses (Form 8829) is a line 11 addition the engine does not separate.`;
  if (partOf(answers.floorPlanInterest, key) > (business.expenses?.otherInterest ?? 0))
    return `${name}: the floor plan financing interest is more than line 16b.`;
  if (partOf(answers.businessInterestIncome, key) > (business.otherIncome ?? 0))
    return `${name}: the business interest income is more than line 6.`;
  return undefined;
}

/* One business's part of line 22; it waits while line 29 or line 13 does. */
export function businessPartOf(
  key: string,
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
  answers: BusinessInterestLimitFactValue,
): Figure<BusinessPart> {
  const reason = businessGap(business, answers, key);
  if (reason) return gap(reason);
  const line13 = line13Depreciation(business);
  if (line13.kind === "gap") return gap(line13.reason);
  const profit = profitBeforeLossRules(business, onReturn);
  if (line13.kind === "waits" || profit === undefined) return { kind: "waits" };
  if (profit < 0)
    return gap(
      `${business.name ?? key}: a business loss meets the excess business loss limit (Form 461) that tentative taxable income applies first; line 22 does not model it.`,
    );
  return {
    kind: "known",
    value: {
      kind: "business",
      key,
      tentativeProfit: profit,
      selfEmploymentEarnings: profit,
      mortgageInterest: roundDollars(business.expenses?.mortgageInterest) ?? 0,
      otherInterest: roundDollars(business.expenses?.otherInterest) ?? 0,
      floorPlanInterest: roundDollars(partOf(answers.floorPlanInterest, key)),
      depreciationAmortizationDepletion: sum(
        line13.amount,
        roundDollars(business.expenses?.depletion),
        line44(business.depreciation),
      ),
      businessInterestIncome: roundDollars(partOf(answers.businessInterestIncome, key)),
    },
  };
}

/* The taxpayer's W-2 social security wages and tips (Schedule SE line 8a); a joint W-2 that names no person waits. */
function socialSecurityWages(facts: ReadonlyArray<FactRow>, joint: boolean): number | undefined {
  const w2s = facts
    .filter((fact) => fact.category === "wages" && isW2FactKey(fact.key))
    .map((fact) => fact.value as W2FactValue);
  const taxpayerSsn = ssnOf(facts.find((fact) => fact.key === "identity.ssn")?.value as string);
  const ownerOf = (w2: W2FactValue) => {
    if (!joint) return "taxpayer";
    if (w2.owner !== undefined) return w2.owner;
    const employee = ssnOf(w2.employee?.ssn);
    if (employee === undefined || taxpayerSsn === undefined) return undefined;
    return employee === taxpayerSsn ? "taxpayer" : "spouse";
  };
  if (w2s.some((w2) => ownerOf(w2) === undefined)) return undefined;
  return sum(...w2s.filter((w2) => ownerOf(w2) === "taxpayer").flatMap((w2) => [w2.box3, w2.box7]));
}

/*
 * Schedule SE lines 3 to 13 on the tentative profit: line 4a is 92.35% of line
 * 3, nothing under $400, line 10 is 12.4% of the smaller of line 6 and line 9
 * (the wage base less line 8a), line 11 is 2.9% of line 6, and line 13 is half
 * of line 12. Lines 8b and 8c (Forms 4137 and 8919) are a gap.
 */
export function tentativeSelfEmploymentDeduction(profit: number, wages: number): number {
  const line4a = netEarnings(profit);
  if (line4a < MIN_NET_EARNINGS) return 0;
  const line8a = roundDollars(wages);
  const line10 =
    line8a >= SOCIAL_SECURITY_WAGE_BASE
      ? 0
      : roundDollars(Math.min(line4a, SOCIAL_SECURITY_WAGE_BASE - line8a) * SOCIAL_SECURITY_RATE);
  const line11 = roundDollars(line4a * MEDICARE_RATE);
  return roundDollars(sum(line10, line11) * DEDUCTIBLE_SHARE);
}

/* Return-level items line 22 does not model next to a business: Forms 4137 and 8919, plan and health deductions. */
export function returnLevelGap(facts: ReadonlyArray<FactRow>): string | undefined {
  const has = (prefix: string) => facts.some((fact) => fact.key.startsWith(prefix));
  if (has("tips.") || has("uncollected_wages."))
    return "Schedule SE lines 8b and 8c (Forms 4137 and 8919) change the self-employment tax deduction in tentative taxable income; line 22 does not model them.";
  if (has("adjustments.self_employed_plan_deduction") || has("se_health_plan."))
    return "A self-employed plan or health insurance deduction is figured from the business's earnings, which the limit changes; line 22 does not model it.";
  return undefined;
}

/*
 * The self-employment tax deduction line 22 takes: Schedule SE on the
 * tentative profits of the businesses and farms under the limit and on the earnings of the activities outside the limit
 * (an excepted business, an excepted farm and its CRP payments; Schedule SE
 * line 3 adds them all), then the part attributable to the businesses under
 * the limit, in proportion to their profit among the activities with a
 * profit. The rest is attributable to the excepted activities, which ATI
 * leaves out (law audit 8990-F11, 8990-F18; QUESTIONS.md item 15).
 */
export function selfEmploymentPart(
  parts: BusinessPart[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  outsideEarnings: number[] = [],
): Figure<number> {
  const wages = socialSecurityWages(facts, joint);
  if (wages === undefined) return { kind: "waits" };
  const limited = sum(...parts.map((part) => part.selfEmploymentEarnings));
  const deduction = tentativeSelfEmploymentDeduction(sum(limited, ...outsideEarnings), wages);
  const profits = sum(limited, ...outsideEarnings.map((amount) => atLeast(0, amount)));
  if (profits === 0 || limited === profits) return { kind: "known", value: deduction };
  return { kind: "known", value: roundDollars((deduction * limited) / profits) };
}

/*
 * Adjusted taxable income from the parts, before the floor at zero: each
 * business's tentative profit with its interest (other than floor plan
 * interest) and its depreciation, amortization and depletion added back and
 * its business interest income taken out, less the self-employment tax
 * deduction, plus the pass-throughs' excess taxable income (lines 14 and 15).
 * Section II reads it: lines 6 and 16 less line 21 is this amount, below zero
 * or not (law audit 8990-F23).
 */
export function atiBeforeFloor(
  parts: BusinessPart[],
  selfEmploymentDeduction: number,
  excessTaxableIncome: number,
): number {
  const businesses = parts.map((part) =>
    sum(
      part.tentativeProfit,
      part.mortgageInterest,
      part.otherInterest,
      -part.floorPlanInterest,
      part.depreciationAmortizationDepletion,
      -part.businessInterestIncome,
    ),
  );
  return sum(...businesses, -selfEmploymentDeduction, excessTaxableIncome);
}

/* Line 22: never below zero (line-22::b01; cfr-26-2025::sec::s1.163(j)-1::b-1-vii). */
export function line22FromParts(
  parts: BusinessPart[],
  selfEmploymentDeduction: number,
  excessTaxableIncome: number,
): number {
  return atLeast(0, atiBeforeFloor(parts, selfEmploymentDeduction, excessTaxableIncome));
}
