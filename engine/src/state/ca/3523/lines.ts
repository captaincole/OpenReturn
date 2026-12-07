/*
 * FTB 3523, Research Credit (2025): the arithmetic, pure. The rates are
 * printed on the form (ca-3523-face-2025::sec::face-part-i::b01 to ::b05).
 * Lines 1 to 4 and 18 to 21 are "to be completed only by corporations (other
 * than S corporations, personal holding companies, and service
 * organizations). Individuals ... begin on line 5" (::b01, ::b03): an
 * individual's return leaves them blank, so line 17a is line 16 and line 31a
 * is line 30.
 */

import type { FixedBaseInputs } from "../../../facts/kinds/researchCredit.js";
import {
  averageGrossReceipts,
  fixedBasePercentage,
  percentageText,
  type FigureGap,
} from "../../../federal/6765/lines.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../../money.js";

/* Line 8 and line 25: "Include 65% of any amount paid or incurred for qualified research performed on your behalf in California" (ca-3523-inst-2025::sec::line-7::b01, ::line-25::b01). */
export const CONTRACT_RESEARCH_RATE = 0.65;
/* "However, use 75% in place of 65% for payments made to a qualified research consortium" (the same blocks). */
export const CONSORTIUM_RATE = 0.75;
/* Line 14: "Multiply line 9 by 50% (.50)"; "The base amount cannot be less than 50% of the current year QREs" (::line-14::b01). */
export const BASE_AMOUNT_FLOOR_RATE = 0.5;
/* Line 16: "Multiply line 15 by 15% (.15)" (face-part-i::b02). */
export const REGULAR_CREDIT_RATE = 0.15;
/* Line 28: "Divide line 27 by 6" (face-part-i::b03). */
export const ASC_DIVISOR = 6;
/* Line 30: "Multiply line 29 by 3% (.03) If you skipped lines 28 and 29, multiply line 26 by 1.3% (0.013)" (face-part-i::b04). */
export const ASC_RATE = 0.03;
export const ASC_NO_HISTORY_RATE = 0.013;
/* Lines 17b and 31b: "87.7% (.877) for individuals, estates, and trusts" (face-part-i::b02, ::b04; ::line-17b::b01). */
export const INDIVIDUAL_REDUCTION_RATE = 0.877;
/*
 * "there is a $5,000,000 limitation on the application of business credits"
 * for taxable years 2024 to 2026 (ca-3523-inst-2025::sec::federal-state-conformity::b03).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;
/* Line 40: "If you are not a corporation, enter 0" (face-part-ii::b01). */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;
/*
 * Line 41: the credit "that would have otherwise been available to reduce tax
 * in this tax year but for the $5,000,000 credit limitation"
 * (::line-41-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * When the limit cannot bind, nothing is disallowed, so nothing is elected.
 */
export const ELECTED_REFUNDABLE_UNDER_THE_LIMIT = 0;
/* "Use credit code 183 when you claim this credit" (::line-39-credit-claimed::b01). */
export const RESEARCH_CREDIT_CODE = "183";

/* The limit can bind only when the tax the business credits offset (Form 540 line 35) is above it. */
export const limitCanBind = (form540Line35: number): boolean =>
  form540Line35 > BUSINESS_CREDIT_LIMIT;

/* What was paid for California research, before the contract percentages. */
export interface ResearchPaid {
  wages?: number;
  supplies?: number;
  computerRental?: number;
  consortium?: number;
  otherContract?: number;
}

/* Lines 5 to 9 (Section A) or 22 to 26 (Section B). */
export interface QualifiedExpenseLines {
  wages?: number;
  supplies?: number;
  computerRental?: number;
  contractResearch?: number;
  total: number;
}

/*
 * Lines 5 to 9. Each amount is whole dollars; line 8 keeps the cents of its
 * two percentages and rounds once (AGENTS.md, document sums).
 */
export function qualifiedExpenseLines(paid: ResearchPaid): QualifiedExpenseLines {
  const consortium = paid.consortium === undefined ? undefined : paid.consortium * CONSORTIUM_RATE;
  const other =
    paid.otherContract === undefined ? undefined : paid.otherContract * CONTRACT_RESEARCH_RATE;
  const lines = {
    wages: roundDollars(paid.wages),
    supplies: roundDollars(paid.supplies),
    computerRental: roundDollars(paid.computerRental),
    contractResearch: roundDollars(sumOrBlank(consortium, other)),
  };
  return {
    ...lines,
    total: sum(lines.wages, lines.supplies, lines.computerRental, lines.contractResearch),
  };
}

/* Line 17b or 31b: the credit times 87.7%, in whole dollars. */
export const reducedCredit = (credit: number): number =>
  roundDollars(credit * INDIVIDUAL_REDUCTION_RATE);

/* Line 10: "The maximum percentage that can be entered on line 10 is 16% (.16)" (::line-10::b01). */
export const FIXED_BASE_CAP = 0.16;
/* A start-up's "first five taxable years ... that the company has QREs" take 3% (::line-10::b01). */
const START_UP_FLAT_YEARS = 5;

/*
 * Line 10 in California amounts. A start-up with no California gross receipts
 * in its base years: "In your sixth year and beyond, if a mathematical
 * calculation is impossible because division by zero gross receipts results
 * in a mathematical error ... you must use a fixed-base percentage of 16%
 * (.16)" (::line-10::b02).
 */
export function californiaFixedBase(inputs: FixedBaseInputs): number | FigureGap {
  const noReceipts =
    inputs.kind === "start_up" &&
    inputs.yearWithQres > START_UP_FLAT_YEARS &&
    (inputs.baseYears ?? []).length > 0 &&
    sum(...(inputs.baseYears ?? []).map((year) => year.grossReceipts)) <= 0;
  return noReceipts ? FIXED_BASE_CAP : fixedBasePercentage(inputs);
}

export interface RegularCreditLines {
  expenses: QualifiedExpenseLines;
  /* Line 10 as a decimal (0.03 for 3%). */
  line10: number;
  line11: number;
  line12: number;
  line13: number;
  line14: number;
  line15: number;
  line16: number;
  line17a: number;
  /* Only with the section 280C(c) election. */
  line17b?: number;
}

/*
 * Section A for an individual. Line 10 is the federal rule in California
 * amounts: an existing company's 1984 to 1988 ratio, a start-up's 3% for its
 * first five years and the later years of IRC section 41(c)(3)(B)(ii),
 * rounded to four places, at most 16% (ca-3523-inst-2025::sec::line-10::b01;
 * federal/6765/lines.ts). Line 11 averages "the four taxable years preceding"
 * the credit year (::line-11::b01), or as many as the business had.
 */
export function regularCreditLines(input: {
  paid: ResearchPaid;
  fixedBase: FixedBaseInputs;
  grossReceiptsPriorYears: number[];
  reduced: boolean;
}): RegularCreditLines | FigureGap {
  const line10 = californiaFixedBase(input.fixedBase);
  if (typeof line10 !== "number") return line10;
  const expenses = qualifiedExpenseLines(input.paid);
  const line11 = averageGrossReceipts(input.grossReceiptsPriorYears);
  const line12 = roundDollars(line11 * line10);
  const line13 = atLeast(0, expenses.total - line12);
  const line14 = roundDollars(expenses.total * BASE_AMOUNT_FLOOR_RATE);
  const line15 = Math.min(line13, line14);
  const line16 = roundDollars(line15 * REGULAR_CREDIT_RATE);
  const line17a = line16;
  const line17b = input.reduced ? reducedCredit(line17a) : undefined;
  return { expenses, line10, line11, line12, line13, line14, line15, line16, line17a, line17b };
}

/* Line 10 as printed, before the printed "%" sign (0.0254 → "2.54"). */
export const fixedBaseText = (rate: number): string => percentageText(rate);

export interface SimplifiedCreditLines {
  expenses: QualifiedExpenseLines;
  line27: number;
  /* Lines 28 and 29 are skipped when a preceding year had no QREs. */
  line28?: number;
  line29?: number;
  line30: number;
  line31a: number;
  /* Only with the section 280C(c) election. */
  line31b?: number;
}

/*
 * Section B for an individual. "If there are no QREs in any 1 of those years,
 * skip lines 28 and 29" (face-part-i::b03), and line 30 is 1.3% of line 26.
 */
export function simplifiedCreditLines(input: {
  paid: ResearchPaid;
  priorThreeYearsQres: number[];
  reduced: boolean;
}): SimplifiedCreditLines {
  const expenses = qualifiedExpenseLines(input.paid);
  const line27 = roundDollars(sum(...input.priorThreeYearsQres));
  const skip = input.priorThreeYearsQres.some((qres) => qres === 0);
  const line28 = skip ? undefined : roundDollars(line27 / ASC_DIVISOR);
  const line29 = line28 === undefined ? undefined : atLeast(0, expenses.total - line28);
  const line30 =
    line29 === undefined
      ? roundDollars(expenses.total * ASC_NO_HISTORY_RATE)
      : roundDollars(line29 * ASC_RATE);
  const line31a = line30;
  const line31b = input.reduced ? reducedCredit(line31a) : undefined;
  return { expenses, line27, line28, line29, line30, line31a, line31b };
}

/* The return's amounts the IRC section 41(g) limit reads (ca-3523-inst-2025::sec::line-32::b03). */
export interface ReturnTax {
  /* Form 540 line 19. */
  taxableIncome: number;
  /* Form 540 line 35. */
  regularTax: number;
  /* Form 540 line 61. */
  alternativeMinimumTax: number;
}

/*
 * "Credit Limit = Taxable income attributable to your interest in the sole
 * proprietorship or pass-through entity (Schedule K-1) ÷ Total taxable income
 * for the year (Form 540, line 19 ...) × (Net income tax)", where net income
 * tax is "regular tax (from Form 540, line 35 ...) plus alternative minimum tax
 * (from Form 540, line 61 ...)" (::line-32::b03). "The percentage ... cannot
 * exceed 100%. If in the current taxable year you had no income attributable
 * to a particular business interest, you cannot claim any research credit
 * related to that business this year" (::b04).
 */
export function section41gLimit(attributableTaxableIncome: number, tax: ReturnTax): number {
  if (attributableTaxableIncome <= 0 || tax.taxableIncome <= 0) return 0;
  const share = Math.min(1, attributableTaxableIncome / tax.taxableIncome);
  return roundDollars(share * sum(tax.regularTax, tax.alternativeMinimumTax));
}

/* One entity's line 32 and line 37 parts under its 41(g) limit. */
export interface PassThroughShare {
  /* The credit after the K-1's noted reduction, before the limit. */
  credit: number;
  line32: number;
  line37: number;
}

/*
 * One entity's credit: reduced by 87.7% when the K-1 notes it (::line-32::b02),
 * then up to the entity's 41(g) limit. Last year's carryover from the same
 * entity takes the limit that is left (::line-37::b01; QUESTIONS.md).
 */
export function passThroughShare(
  entity: { credit: number; k1NotesReduction: boolean; carryover?: number },
  limit: number,
): PassThroughShare {
  const credit = entity.k1NotesReduction
    ? reducedCredit(entity.credit)
    : roundDollars(entity.credit);
  const line32 = Math.min(credit, limit);
  const line37 = Math.min(roundDollars(entity.carryover ?? 0), atLeast(0, limit - line32));
  return { credit, line32, line37 };
}

/*
 * Passive research credits (code 183) grouped by activity/entity interest:
 * each interest's credits share one IRC section 41(g) limit
 * (ca-3523-inst-2025::sec::line-32::b03, ::b04; R&TC section 17052.12(j)).
 */
export function passiveResearchLimited(
  items: ReadonlyArray<{
    activityName: string;
    amount: number;
    attributableTaxableIncome: number;
  }>,
  tax: ReturnTax,
): number {
  const byActivity = new Map<string, { amount: number; limit: number }>();
  for (const item of items) {
    const key = item.activityName.trim().toLowerCase();
    const limit = section41gLimit(item.attributableTaxableIncome, tax);
    const prev = byActivity.get(key);
    if (prev === undefined) {
      byActivity.set(key, { amount: roundDollars(item.amount), limit });
    } else {
      byActivity.set(key, {
        amount: sum(prev.amount, roundDollars(item.amount)),
        limit: Math.min(prev.limit, limit),
      });
    }
  }
  return sum(...[...byActivity.values()].map((entry) => Math.min(entry.amount, entry.limit)));
}

/* Line 35: "Subtract line 34 from line 33". */
export const line35 = (line33: number, line34: number): number => atLeast(0, line33 - line34);

/* Line 38: "Add line 35 through line 37". */
export const line38 = (line35Amount: number, line36: number, line37: number): number =>
  sum(line35Amount, line36, line37);

/* Line 42: "Subtract lines 39, 40, and 41 from line 38" (face-part-ii::b01). */
export const line42 = (line38Amount: number, line39: number, line40: number, line41: number) =>
  atLeast(0, line38Amount - line39 - line40 - line41);
