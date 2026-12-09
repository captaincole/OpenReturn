/*
 * Schedule R (Form 5471)'s own rules, pure: who completes it, the rows of a
 * corporation's distributions, the pages they need, and the totals other
 * schedules read. Every amount is in the corporation's functional currency,
 * rounded to whole units as each row prints it (AGENTS.md, whole-dollar rounding).
 */

import type {
  ForeignCorporationDistribution,
  ForeignCorporationDistributionPart,
  ForeignCorporationDistributionsFactValue,
  ForeignCorporationDistributionTreatment,
  ForeignCorporationFilerCategory,
} from "../../facts/index.js";
import { isIsoDate } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * The chart "Filing Requirements for Categories of Filers" (instructions page 8,
 * irs-5471-inst-2025::sec::schedule-a::b01): "Separate Schedule R" is checked
 * for Categories 4 and 5a only. The sole owner of a CFC, in both, completes
 * "separate Schedules E, G-1, H, H-1, I-1, J, M, P, Q, and R" (::who-must-file::b01).
 */
export const SCHEDULE_R_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["4", "5a"];

/* The form prints lines 1 through 24 (irs-5471-schr-face-2025::sec::face-page-1::b01). */
export const ROWS_PER_PAGE = 24;

export const completesScheduleR = (categories: readonly ForeignCorporationFilerCategory[]) =>
  categories.some((category) => SCHEDULE_R_CATEGORIES.includes(category));

/* How a distribution was paid, for column (a): "whether the distribution was cash or noncash" (::name-of-person-filing-form-5471::b01). */
export type DistributionForm = "cash" | "noncash" | "cash and noncash";

interface TreatmentRule {
  /* Column (d): "Do not report any part of a distribution that is not from E&P in column (d)" (::b03). */
  fromEarningsAndProfits: boolean;
  /* Column (a), in the words of the instructions' examples (::b01, ::b02). */
  describe: (form: DistributionForm) => string;
}

/*
 * The five parts of the example "a cash distribution of $100" (::b02). A
 * distribution of PTEP and a dividend are out of E&P ("An actual distribution
 * is first out of PTEP, if any, and then out of the section 959(c)(3)
 * balance", ::b03); a return of basis under section 301(c)(2) and gain under
 * section 301(c)(3) are the part of a distribution that is not.
 */
export const TREATMENT_RULES: Record<ForeignCorporationDistributionTreatment, TreatmentRule> = {
  ptep_section_959a: {
    fromEarningsAndProfits: true,
    describe: (form) => `Nontaxable ${form} distribution of PTEP under section 959(a)`,
  },
  dividend_section_245a: {
    fromEarningsAndProfits: true,
    describe: (form) =>
      `Taxable ${form} dividend eligible for a dividends received deduction under section 245A`,
  },
  dividend_section_301c1: {
    fromEarningsAndProfits: true,
    describe: (form) => `Taxable ${form} dividend under section 301(c)(1)`,
  },
  basis_section_301c2: {
    fromEarningsAndProfits: false,
    describe: (form) =>
      `Nontaxable ${form} distribution applied against basis under section 301(c)(2)`,
  },
  gain_section_301c3: {
    fromEarningsAndProfits: false,
    describe: (form) =>
      `Taxable ${form} distribution treated as gain from the sale or exchange of property under section 301(c)(3)`,
  },
};

/* Property with a value makes a distribution noncash; money and property make it both. */
export function distributionFormOf(distribution: ForeignCorporationDistribution): DistributionForm {
  const property = (distribution.property ?? []).length > 0;
  if (!property) return "cash";
  return distribution.money > 0 ? "cash and noncash" : "noncash";
}

/*
 * Column (c): "the amount of any money paid to the shareholder plus the FMV
 * of any property transferred to the shareholder. However, this amount is
 * reduced (but not below zero) by" the liabilities the shareholder assumes and
 * the liabilities the property is subject to (::b02, ::b03).
 */
export function distributionAmount(distribution: ForeignCorporationDistribution): number {
  const fairMarketValue = sum(...(distribution.property ?? []).map((each) => each.fairMarketValue));
  const before = sum(distribution.money, fairMarketValue);
  return atLeast(0, before - sum(distribution.liabilities));
}

/* Column (b): "Enter the month, day, and year using the following format: MM-DD-YYYY" (::b02). */
export function scheduleRDate(date: string | undefined): string | undefined {
  if (!isIsoDate(date)) return undefined;
  const [year, month, day] = date.split("-");
  return `${month}-${day}-${year}`;
}

export type RowTreatment = ForeignCorporationDistributionTreatment | "other";

/* One printed row: one part of one distribution. */
export interface ScheduleRRow {
  treatment: RowTreatment | undefined;
  description: string | undefined;
  date: string | undefined;
  amount: number;
  earningsAndProfits: number;
  /* The distribution has property: its row needs the attached statement (::b02). */
  noncash: boolean;
  /* True when this row is a distribution of previously taxed E&P (section 959(a) or other PTEP such as section 959(b)). */
  isPtep?: boolean;
  /* The parts add to another amount than the distribution's column (c) amount. */
  partsDifference?: { parts: number; distribution: number };
}

const OTHER_PTEP_DESCRIPTION = /\b(ptep|959)\b/i;

function partIsPtep(part: ForeignCorporationDistributionPart): boolean {
  if (part.treatment === "ptep_section_959a") return true;
  if (part.treatment !== "other" || !part.fromEarningsAndProfits) return false;
  if (part.isPtep !== undefined) return part.isPtep;
  return OTHER_PTEP_DESCRIPTION.test(part.description);
}

function partRule(part: ForeignCorporationDistributionPart, form: DistributionForm) {
  if (part.treatment === "other") {
    return { description: part.description, fromEarningsAndProfits: part.fromEarningsAndProfits };
  }
  const rule = TREATMENT_RULES[part.treatment];
  return { description: rule.describe(form), fromEarningsAndProfits: rule.fromEarningsAndProfits };
}

/*
 * A distribution with an amount but no parts by code section: one row with its
 * date and amount, flagged, so the payment is never dropped and never reads as
 * a zero row (column (c), ::b02: "the amount of any money paid ... plus the FMV").
 */
function unsplitRow(
  distribution: ForeignCorporationDistribution,
  total: number,
  form: DistributionForm,
): ScheduleRRow {
  return {
    treatment: undefined,
    description: undefined,
    date: scheduleRDate(distribution.date),
    amount: total,
    earningsAndProfits: 0,
    noncash: form !== "cash",
    partsDifference: { parts: 0, distribution: total },
  };
}

/* The rows of one distribution, one per part, in the order stated. */
export function distributionRows(distribution: ForeignCorporationDistribution): ScheduleRRow[] {
  const form = distributionFormOf(distribution);
  const partsTotal = roundDollars(sum(...distribution.parts.map((part) => part.amount)));
  const total = roundDollars(distributionAmount(distribution));
  const partsDifference =
    partsTotal === total ? undefined : { parts: partsTotal, distribution: total };
  if (distribution.parts.length === 0) {
    if (partsDifference !== undefined) return [unsplitRow(distribution, total, form)];
    if (form !== "cash") {
      return [
        {
          treatment: undefined,
          description: undefined,
          date: scheduleRDate(distribution.date),
          amount: 0,
          earningsAndProfits: 0,
          noncash: true,
        },
      ];
    }
    return [];
  }
  return distribution.parts.map((part) => {
    const rule = partRule(part, form);
    const amount = roundDollars(part.amount);
    const isPtep = partIsPtep(part);
    return {
      treatment: part.treatment,
      description: rule.description,
      date: scheduleRDate(distribution.date),
      amount,
      earningsAndProfits: rule.fromEarningsAndProfits ? amount : 0,
      noncash: form !== "cash",
      ...(isPtep ? { isPtep: true } : {}),
      ...(partsDifference === undefined ? {} : { partsDifference }),
    };
  });
}

/*
 * "When a schedule is required but all amounts are zero, the schedule should
 * still be filed with one or more zero amounts" (::who-must-file::b01). With
 * no distribution, line 1 shows 0 in columns (c) and (d).
 */
export const ZERO_ROW: ScheduleRRow = {
  treatment: undefined,
  description: undefined,
  date: undefined,
  amount: 0,
  earningsAndProfits: 0,
  noncash: false,
};

/* Every row of the schedule, in the order of the distributions. */
export function scheduleRRows(value: ForeignCorporationDistributionsFactValue): ScheduleRRow[] {
  const rows = value.distributions.flatMap(distributionRows);
  return rows.length === 0 ? [ZERO_ROW] : rows;
}

/*
 * "Complete all entry spaces in the section and attach the remaining
 * information on additional sheets. The additional sheets must conform with
 * the IRS version of that section" (irs-5471-inst-2025::sec::specific-instructions::b01).
 * Each 24 rows fill one page; the rows after them go on another Schedule R
 * page with the same header.
 */
export function scheduleRPages(rows: readonly ScheduleRRow[]): ScheduleRRow[][] {
  const pages: ScheduleRRow[][] = [];
  for (let start = 0; start < rows.length; start += ROWS_PER_PAGE) {
    pages.push(rows.slice(start, start + ROWS_PER_PAGE));
  }
  return pages.length === 0 ? [[]] : pages;
}

/*
 * The total of column (d): "the total of all amounts entered in column (d) of
 * Schedule R (Form 5471), must equal the amount on line 9, column (f), of the
 * Schedule J (Form 5471)" with code "TOTAL" (irs-5471-inst-2025::sec::line-9-3::b01).
 * Schedule J reports it as a negative number ("Report actual distributions as
 * negative numbers", the same block).
 */
export function earningsAndProfitsDistributed(rows: readonly ScheduleRRow[]): number {
  return sum(...rows.map((row) => row.earningsAndProfits));
}

/* The gap's reason for a distribution whose parts do not settle its amount. */
export function partsGapReason(difference: NonNullable<ScheduleRRow["partsDifference"]>): string {
  if (difference.parts === 0) {
    return `This distribution of ${difference.distribution} has no parts by code section; columns (a), (c) and (d) wait for its split (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b01).`;
  }
  return `The parts of this distribution add to ${difference.parts}, not its amount of ${difference.distribution} (money plus property, less liabilities); the stated parts need correcting.`;
}

/* The first row whose distribution's parts do not settle its amount, if any. */
export function unsettledRow(rows: readonly ScheduleRRow[]): ScheduleRRow | undefined {
  return rows.find((row) => row.partsDifference !== undefined);
}

/* The column (d) amounts of the PTEP rows: the distributions of PTEP (separate Schedule P, Part I, line 8; ::b04). */
export function ptepDistributed(rows: readonly ScheduleRRow[]): number {
  const ptep = rows.filter((row) => row.treatment === "ptep_section_959a" || row.isPtep === true);
  return sum(...ptep.map((row) => row.earningsAndProfits));
}
