/*
 * Schedule C (Form 1116) as printed: the copies (one for each category), and in
 * each copy the relation back years of Parts I and II with their payor rows,
 * Parts III and IV (one row for each relation back year) and Part V (one row
 * for each contested tax). Rows are data; each part has one function. A part
 * with more years or rows than it prints is a gap: the instructions ask for an
 * attached statement (irs-1116-schc-inst-2025::sec::specific-instructions::b01),
 * and the engine writes no statements.
 */

import { isoDayOf } from "../../currency/rates.js";
import {
  categoryNamesCountry,
  electedOnEarlierReturn,
  makeForeignTaxOriginalReturnKey,
  scheduleCCopyId,
  type ContestedForeignTaxFact,
  type ContestedForeignTaxValue,
  type ForeignIncomeCategory,
  type ForeignTaxOriginalReturnValue,
  type ForeignTaxRedeterminationFact,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import {
  redeterminedForeignTaxes,
  rowAmounts,
  subtotalOf,
  twoYearRuleDate,
  yearOf,
  type RowAmounts,
  type Subtotal,
} from "./lines.js";

export interface Gap {
  gap: string;
}

export interface PayorRow {
  factKey: string;
  payorName: string;
  payorId: string;
  country: string;
  /* Column 4; undefined when the fact gives none and the 2-year rule does not set it. */
  date: string | undefined;
  foreignTaxYearEnd: string;
  /* Column 9 as stated. */
  rate: string;
  /* Columns 6–8 and 10–12; undefined while column 9 is not a rate. */
  amounts: RowAmounts | undefined;
  contestedTaxReferenceId?: string;
  twoYearRule: boolean;
  /* A row-level gap (for example, a 2-year-rule deemed refund for a cash-basis taxpayer). */
  gap?: Gap;
}

export interface YearBlock {
  yearEnd: string;
  rows: PayorRow[];
  subtotal: Subtotal | Gap | undefined;
}

export interface PartIIIRow {
  yearEnd: string;
  /* Column 2; a gap when an increase or 2-year-rule deemed refund of the year is invalid on cash basis. */
  redetermined: number | Gap | undefined;
  original: ForeignTaxOriginalReturnValue | undefined;
}

export interface PartIVRow {
  yearEnd: string;
  original: ForeignTaxOriginalReturnValue | undefined;
}

export interface PartVRow {
  relationBackYearEnd: string;
  payorName: string;
  referenceId: string;
  country: string;
  provisionalCredit: number;
  resolved: boolean;
  dateResolved: string | undefined;
  taxRefunded: number | undefined;
  additionalTaxPaid: number | undefined;
}

export interface ScheduleCCopy {
  copyId: string;
  category: ForeignIncomeCategory;
  categoryCountry: string | undefined;
  partI: YearBlock[] | Gap;
  partII: YearBlock[] | Gap;
  /* Part III: each relation back year of Parts I and II. */
  partIII: PartIIIRow[] | Gap;
  /* Part IV: each relation back year and other affected tax year (e.g. FTC carryover years). */
  partIV: PartIVRow[] | Gap;
  partV: PartVRow[] | Gap;
}

/* Inputs a copy reads besides its facts. */
export interface PlanInputs {
  /* Form 1116 Part II box (k): the taxpayer credits foreign taxes when they accrue. */
  claimAccrued: boolean;
  originalReturn: (key: string) => ForeignTaxOriginalReturnValue | undefined;
  /* Return tax year (default 2025), used to check Part V resolution timing. */
  taxYear?: number;
}

/* What the form prints: two relation back years, three payors each, five contested taxes. */
export const YEARS_PRINTED = 2;
export const PAYORS_PRINTED = 3;
export const CONTESTS_PRINTED = 5;

/* The boxes a to g, in the order of the form. */
const CATEGORY_ORDER: readonly ForeignIncomeCategory[] = [
  "section_951a",
  "foreign_branch",
  "passive",
  "general",
  "section_901j",
  "treaty_resourced",
  "lump_sum",
];

export const isGap = (value: unknown): value is Gap =>
  typeof value === "object" && value !== null && "gap" in value;

const statementGap = (part: string, what: string): Gap => ({
  gap: `${part} has ${what}: the instructions ask for an attached statement in the format of Schedule C (irs-1116-schc-inst-2025::sec::specific-instructions::b01), and the engine writes no statements.`,
});

export const CASH_BASIS_GAP: Gap = {
  gap: "An additional foreign tax for an earlier year is not a redetermination for a taxpayer who credits foreign taxes when paid: it goes on this year's Form 1116 Part II, not Schedule C Part I (irs-1116-schc-inst-2025::sec::purpose-of-schedule::b01). Record it as a stated foreign tax, or record that the taxpayer credits taxes when they accrue.",
};

export const TWO_YEAR_RULE_CASH_BASIS_GAP: Gap = {
  gap: "The section 905(c)(2) 2-year rule applies only to accrued foreign income taxes not paid within 24 months (26 U.S.C. 905(a), 905(c)(2); 26 CFR 1.905-3(a); irs-1116-schc-inst-2025::sec::part-ii::b02), not to a taxpayer who credits foreign taxes when paid. Remove the 2-year rule flag, or record that the taxpayer credits taxes when they accrue.",
};

/* Most recent year first ("starting with the most recent", the Part I and II headings). */
const byYearDescending = (first: string, second: string) =>
  (isoDayOf(second) ?? "").localeCompare(isoDayOf(first) ?? "");

function payorRow(fact: ForeignTaxRedeterminationFact, claimAccrued = true): PayorRow {
  const { value } = fact;
  const twoYearRule = value.change === "decrease" && value.twoYearRule === true;
  return {
    factKey: fact.key,
    payorName: value.payorName,
    payorId: value.payorId,
    country: value.country,
    date: twoYearRule ? twoYearRuleDate(value.relationBackYearEnd) : value.date,
    foreignTaxYearEnd: value.foreignTaxYearEnd,
    rate: value.originalExchangeRate,
    amounts: rowAmounts(value),
    contestedTaxReferenceId:
      value.change === "increase" ? value.contestedTaxReferenceId : undefined,
    twoYearRule,
    ...(twoYearRule && !claimAccrued ? { gap: TWO_YEAR_RULE_CASH_BASIS_GAP } : {}),
  };
}

function yearsOf(facts: readonly ForeignTaxRedeterminationFact[]): string[] {
  return [...new Set(facts.map((fact) => fact.value.relationBackYearEnd))].sort(byYearDescending);
}

function affectedYearsOf(facts: readonly ForeignTaxRedeterminationFact[]): string[] {
  const years = new Set<string>();
  for (const fact of facts) {
    years.add(fact.value.relationBackYearEnd);
    for (const affected of fact.value.otherAffectedYears ?? []) {
      if (yearOf(affected) !== undefined) years.add(affected);
    }
  }
  return [...years].sort(byYearDescending);
}

/* Part I or Part II: the relation back years, most recent first, each with its payors and subtotal. */
export function yearBlocks(
  part: string,
  facts: readonly ForeignTaxRedeterminationFact[],
  claimAccrued = true,
): YearBlock[] | Gap {
  const blocks = yearsOf(facts).map((yearEnd) => {
    const rows = facts
      .filter((fact) => fact.value.relationBackYearEnd === yearEnd)
      .map((fact) => payorRow(fact, claimAccrued));
    const rowGap = rows.find((row) => row.gap !== undefined)?.gap;
    return {
      yearEnd,
      rows,
      subtotal: rowGap ?? subtotalOf(rows.map((row) => row.amounts)),
    };
  });
  if (blocks.length > YEARS_PRINTED)
    return statementGap(part, `${blocks.length} relation back years`);
  const crowded = blocks.find((block) => block.rows.length > PAYORS_PRINTED);
  if (crowded) return statementGap(part, `${crowded.rows.length} payors for ${crowded.yearEnd}`);
  return blocks;
}

/* Column 10 of the facts of one year, or undefined while one waits for its rate. */
function dollarsOf(facts: readonly ForeignTaxRedeterminationFact[]): number[] | undefined {
  const amounts = facts.map((fact) => rowAmounts(fact.value)?.col10);
  return amounts.some((amount) => amount === undefined) ? undefined : (amounts as number[]);
}

/* Part III: one row for each relation back year of Parts I and II (part-iii::b01). */
export function partIIIRows(
  copyId: string,
  facts: readonly ForeignTaxRedeterminationFact[],
  inputs: PlanInputs,
): PartIIIRow[] | Gap {
  const years = yearsOf(facts);
  if (years.length > YEARS_PRINTED) {
    return statementGap("Part III", `${years.length} relation back years`);
  }
  return years.map((yearEnd) => {
    const ofYear = facts.filter((fact) => fact.value.relationBackYearEnd === yearEnd);
    const increases = ofYear.filter((fact) => fact.value.change === "increase");
    const decreases = ofYear.filter((fact) => fact.value.change === "decrease");
    const cashBasisTwoYearRule =
      !inputs.claimAccrued && decreases.some((fact) => fact.value.twoYearRule === true);
    const year = yearOf(yearEnd);
    const original =
      year === undefined
        ? undefined
        : inputs.originalReturn(makeForeignTaxOriginalReturnKey(copyId, year));
    const up = dollarsOf(increases);
    const down = dollarsOf(decreases);
    const redetermined =
      increases.length > 0 && !inputs.claimAccrued
        ? CASH_BASIS_GAP
        : cashBasisTwoYearRule
          ? TWO_YEAR_RULE_CASH_BASIS_GAP
          : original === undefined || up === undefined || down === undefined
            ? undefined
            : redeterminedForeignTaxes(original.foreignTaxesOnOriginalReturn, up, down);
    return { yearEnd, redetermined, original };
  });
}

/* Part IV: one row for each relation back year and other affected tax year (part-iv::b01). */
export function partIVRows(
  copyId: string,
  facts: readonly ForeignTaxRedeterminationFact[],
  inputs: PlanInputs,
): PartIVRow[] | Gap {
  const years = affectedYearsOf(facts);
  if (years.length > YEARS_PRINTED) {
    return statementGap("Part IV", `${years.length} affected tax years`);
  }
  return years.map((yearEnd) => {
    const year = yearOf(yearEnd);
    const original =
      year === undefined
        ? undefined
        : inputs.originalReturn(makeForeignTaxOriginalReturnKey(copyId, year));
    return { yearEnd, original };
  });
}

/*
 * A contested tax with every answer Part V needs. The fact kind holds the
 * answers of Form 7204 too, so these four are optional there.
 */
const PART_V_ANSWERS = ["category", "referenceId", "provisionalCredit", "resolved"] as const;

export interface PartVContestFact extends ContestedForeignTaxFact {
  value: ContestedForeignTaxValue &
    Required<Pick<ContestedForeignTaxValue, (typeof PART_V_ANSWERS)[number]>>;
}

export const hasPartVAnswers = (fact: ContestedForeignTaxFact): fact is PartVContestFact =>
  PART_V_ANSWERS.every((name) => fact.value[name] !== undefined) &&
  (!categoryNamesCountry(fact.value.category!) || Boolean(fact.value.categoryCountry));

/*
 * Whether Part V reports the contest this year: "For each tax year following
 * the year in which a provisional foreign tax credit election is made on Form
 * 7204, up to and including the tax year in which the contest is resolved"
 * (purpose-of-schedule::b03). A contest elected this year is on this year's Form
 * 7204, not in Part V; a contest resolved before this year is not reported.
 */
export function reportsContest(fact: ContestedForeignTaxFact, taxYear: number): boolean {
  const electedBefore =
    fact.value.electionYear !== undefined
      ? fact.value.electionYear < taxYear
      : electedOnEarlierReturn(fact.value, taxYear);
  if (!electedBefore) return false;
  if (!fact.value.resolved) return true;
  const year = yearOf(fact.value.dateResolved ?? "");
  return year === undefined || Number(year) >= taxYear;
}

const positiveDollars = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? roundDollars(amount) : undefined;

/* Part V (part-v::b01, b02): columns 8 to 10 for a contest resolved in or before taxYear only. */
export function partVRows(facts: readonly PartVContestFact[], taxYear = 2025): PartVRow[] | Gap {
  if (facts.length > CONTESTS_PRINTED)
    return statementGap("Part V", `${facts.length} contested taxes`);
  return facts.map(({ value }) => {
    const resolvedYear = value.dateResolved ? yearOf(value.dateResolved) : undefined;
    const resolvedInYear =
      value.resolved && (resolvedYear === undefined || Number(resolvedYear) <= taxYear);
    return {
      relationBackYearEnd: value.relationBackYearEnd,
      payorName: value.payorName,
      referenceId: value.referenceId,
      country: value.country,
      provisionalCredit: roundDollars(value.provisionalCredit),
      resolved: resolvedInYear,
      dateResolved: resolvedInYear ? value.dateResolved : undefined,
      taxRefunded: resolvedInYear ? positiveDollars(value.taxRefunded) : undefined,
      additionalTaxPaid: resolvedInYear ? positiveDollars(value.additionalTaxPaid) : undefined,
    };
  });
}

interface Keyed {
  value: { category: ForeignIncomeCategory; categoryCountry?: string };
}

const copyIdOf = (fact: Keyed) => scheduleCCopyId(fact.value.category, fact.value.categoryCountry);

/* The copies, in the order of the boxes, then of the country codes. */
export function scheduleCCopies(
  redeterminations: readonly ForeignTaxRedeterminationFact[],
  contests: readonly PartVContestFact[],
  inputs: PlanInputs,
): ScheduleCCopy[] {
  const all: Keyed[] = [...redeterminations, ...contests];
  const firstOf = new Map<string, Keyed>();
  for (const fact of all) if (!firstOf.has(copyIdOf(fact))) firstOf.set(copyIdOf(fact), fact);
  const order = (fact: Keyed) => CATEGORY_ORDER.indexOf(fact.value.category);
  const heads = [...firstOf.values()].sort(
    (first, second) =>
      order(first) - order(second) || copyIdOf(first).localeCompare(copyIdOf(second)),
  );
  return heads.map((head) => {
    const copyId = copyIdOf(head);
    const own = redeterminations.filter((fact) => copyIdOf(fact) === copyId);
    const increases = own.filter((fact) => fact.value.change === "increase");
    const { category, categoryCountry } = head.value;
    return {
      copyId,
      category,
      categoryCountry: categoryNamesCountry(category) ? categoryCountry : undefined,
      partI:
        increases.length > 0 && !inputs.claimAccrued
          ? CASH_BASIS_GAP
          : yearBlocks("Part I", increases),
      partII: yearBlocks(
        "Part II",
        own.filter((fact) => fact.value.change === "decrease"),
        inputs.claimAccrued,
      ),
      partIII: partIIIRows(copyId, own, inputs),
      partIV: partIVRows(copyId, own, inputs),
      partV: partVRows(
        contests.filter((fact) => copyIdOf(fact) === copyId),
        inputs.taxYear,
      ),
    };
  });
}
