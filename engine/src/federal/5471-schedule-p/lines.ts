/*
 * Schedule P's own arithmetic, pure: the lines of one part from the stated
 * lines, the "TOTAL" Schedule P that adds the categories, and the section
 * 986(c) gain or loss on the distributions. Each stated amount is rounded to
 * whole units first (AGENTS.md, whole-dollar rounding), so a figured line is
 * the sum of printed lines.
 */

import {
  PTEP_GROUPS,
  type PtepAccount,
  type PtepDistribution,
  type PtepGroup,
  type PtepRow,
  type Section965Reduction,
} from "../../facts/index.js";
import {
  dollarsFromForeign,
  roundDollars,
  sum,
  sumOrBlank,
  type UnitsPerDollar,
} from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

/* The lines of a part, in form order; 1c, 6 and 12 are figured and line 8 comes from the distributions. */
export const SCHEDULE_P_LINES = [
  "1a",
  "1b",
  "1c",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
] as const;

export type SchedulePLine = (typeof SCHEDULE_P_LINES)[number];

/* The stated lines: every line except the three the form figures. */
export type StatedLine = Exclude<SchedulePLine, "1c" | "6" | "12">;

export type StatedLines = Record<StatedLine, PtepRow>;

/* One part as printed: each line across the groups (a group with no amount is absent). */
export type PartLines = Record<SchedulePLine, PtepRow>;

/* The fact's name of each stated line except line 8. */
const ACCOUNT_LINES: ReadonlyArray<[Exclude<StatedLine, "8">, keyof PtepAccount]> = [
  ["1a", "beginningBalance"],
  ["1b", "beginningAdjustments"],
  ["2", "unsuspendedTaxes"],
  ["3", "lowerTierDistributions"],
  ["4", "nonrecognitionCarryover"],
  ["5", "adjustmentsBeforeInclusions"],
  ["7", "reclassifiedFrom959c3"],
  ["9", "reclassifiedTo959c1"],
  ["10", "usPropertyReclassified"],
  ["11", "adjustmentsAfterInclusions"],
];

/* A stated row, each amount rounded to whole units. */
function roundedRow(row: PtepRow | undefined): PtepRow {
  const out: PtepRow = {};
  for (const group of PTEP_GROUPS) {
    const value = row?.[group];
    if (typeof value === "number") out[group] = roundDollars(value);
  }
  return out;
}

/*
 * Line 8: "Report actual distributions as negative numbers"
 * (irs-5471-inst-2025::sec::line-9-3::b01). Each group's distributions add
 * with their cents and the total rounds once.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-p-1): line 8 holds only
 * the distributions of PTEP. The Schedule R text says "Amounts entered in
 * Schedule R (Form 5471), column (d), are also included on line 9, column
 * (f), of Schedule J (Form 5471) and Part I, line 8, of Schedule P"
 * (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b04), and column
 * (d) is every distribution out of E&P, a dividend out of section 959(c)(3)
 * E&P too (::name-of-person-filing-form-5471::b03). The face names line 8
 * "Actual distributions of previously taxed E&P"
 * (irs-5471-schp-face-2025::sec::face-part-i::b01), and its columns are PTEP
 * groups only. The engine follows the face, because the form's arithmetic
 * has no column for E&P that was never taxed.
 */
export function distributionsRow(
  distributions: readonly PtepDistribution[],
  amountOf: (distribution: PtepDistribution) => number,
): PtepRow {
  const out: PtepRow = {};
  for (const group of PTEP_GROUPS) {
    const own = distributions.filter((distribution) => distribution.group === group);
    if (own.length > 0) out[group] = -roundDollars(sum(...own.map(amountOf)));
  }
  return out;
}

/* One part's stated lines, from the fact's account and the line 8 row. */
export function statedLinesOf(account: PtepAccount | undefined, line8: PtepRow): StatedLines {
  const entries = ACCOUNT_LINES.map(([line, name]) => [line, roundedRow(account?.[name])]);
  return { ...(Object.fromEntries(entries) as Omit<StatedLines, "8">), "8": line8 };
}

/* Each group of several rows added; blank when no row has an amount for it. */
function addedRows(...rows: PtepRow[]): PtepRow {
  const out: PtepRow = {};
  for (const group of PTEP_GROUPS) {
    const value = sumOrBlank(...rows.map((row) => row[group]));
    if (value !== undefined) out[group] = value;
  }
  return out;
}

/*
 * The figured lines, as the face prints them (irs-5471-schp-face-2025::sec::face-part-i::b01):
 * 1c "combine lines 1a and 1b"; 6 "combine lines 1c through 5";
 * 12 "combine lines 6 through 11".
 */
export function partLines(stated: StatedLines): PartLines {
  const line1c = addedRows(stated["1a"], stated["1b"]);
  const line6 = addedRows(line1c, stated["2"], stated["3"], stated["4"], stated["5"]);
  const line12 = addedRows(
    line6,
    stated["7"],
    stated["8"],
    stated["9"],
    stated["10"],
    stated["11"],
  );
  return { ...stated, "1c": line1c, "6": line6, "12": line12 };
}

/* Column (k), Total: the line's columns (a) through (j). */
export function totalColumn(row: PtepRow): number | undefined {
  return sumOrBlank(...PTEP_GROUPS.map((group) => row[group]));
}

/*
 * The "TOTAL" Schedule P: "complete and file a separate Schedule P using code
 * 'TOTAL' that aggregates all amounts listed for each line and column of all
 * other Schedules P" (irs-5471-inst-2025::sec::schedule-p::b05).
 */
export function aggregatedLines(parts: readonly StatedLines[]): StatedLines {
  const out = {} as StatedLines;
  for (const line of SCHEDULE_P_LINES) {
    if (line === "1c" || line === "6" || line === "12") continue;
    out[line] = addedRows(...parts.map((part) => part[line]));
  }
  return out;
}

/* Section 959(c)(1) groups (columns (a)-(e)) must be exhausted before section 959(c)(2) groups (columns (f)-(j)). */
export const SECTION_959C1_GROUPS: readonly PtepGroup[] = ["a", "b", "c", "d", "e"];
export const SECTION_959C2_GROUPS: readonly PtepGroup[] = ["f", "g", "h", "i", "j"];

/*
 * Check IRC 959(c)(1)-before-(c)(2) statutory ordering and available functional-currency
 * balances (line 6 + line 7) against line 8 distributions (usc-26-2025::sec::s959::c-1,
 * ::c-2; cfr-26-2025::sec::s1.959-3::b-1, ::b-2).
 */
export function distributionOrderGaps(partI: PartLines): Partial<Record<PtepGroup, Unsupported>> {
  const gaps: Partial<Record<PtepGroup, Unsupported>> = {};
  const available = (group: PtepGroup) => (partI["6"][group] ?? 0) + (partI["7"][group] ?? 0);
  const distributed = (group: PtepGroup) => -(partI["8"][group] ?? 0);

  for (const group of PTEP_GROUPS) {
    const paid = distributed(group);
    if (paid <= 0) continue;
    const avail = Math.max(0, available(group));
    if (paid > avail) {
      gaps[group] = unsupported(
        `Part I line 8, column (${group}): PTEP distribution of ${paid} exceeds the available balance of ${avail} on lines 6 and 7 (26 U.S.C. 959(c); 26 CFR 1.959-3(b)).`,
      );
    }
  }

  const unexhaustedC1 = SECTION_959C1_GROUPS.find((group) => {
    const avail = available(group);
    return avail > 0 && distributed(group) < avail;
  });
  if (unexhaustedC1 !== undefined) {
    for (const group of SECTION_959C2_GROUPS) {
      if (distributed(group) > 0 && gaps[group] === undefined) {
        gaps[group] = unsupported(
          `Part I line 8, column (${group}): a distribution cannot be sourced from section 959(c)(2) PTEP (columns (f)-(j)) while positive section 959(c)(1) PTEP remains unexhausted in column (${unexhaustedC1}) (26 U.S.C. 959(c)(1)-(2); 26 CFR 1.959-3(b)).`,
        );
      }
    }
  }
  return gaps;
}

/*
 * The groups with no section 986(c) gain or loss: "Do not include any foreign
 * currency gain or loss with respect to PTEP within the reclassified section
 * 965(b) PTEP group or the section 965(b) PTEP group"
 * (irs-5471-inst-2025::sec::line-6::b01; Regs. 1.986(c)-1(c)).
 */
export const GROUPS_WITHOUT_EXCHANGE_GAIN: readonly PtepGroup[] = ["b", "g"];

/* The section 965(a) groups, whose gain or loss Regs. 1.986(c)-1(b) reduces (::line-6::b01). */
export const SECTION_965A_GROUPS: readonly PtepGroup[] = ["a", "f"];

/*
 * The share of a section 965(a) gain or loss that is recognized: "reduced in
 * the same proportion as the reduction by a section 965(c) deduction amount
 * ... of the section 965(a) inclusion amount" (cfr-26-2025::sec::s1.986(c)-1::b).
 */
export function section965aShare(reduction: Section965Reduction): number {
  return 1 - reduction.deductionAmount / reduction.inclusionAmount;
}

/*
 * The section 986(c) gain (above 0) or loss (below 0) on one distribution, in
 * dollars with cents: the distribution translated at the spot rate of its day
 * (IRC 989(b)(1), usc-26-2025::sec::s989::b), less the shareholder's dollar
 * basis in the PTEP distributed. The IRS Practice Unit INT-T-221 works it the
 * same way: 100u at $1.30 is $130, less a basis of $100, a gain of $30. A
 * corporation whose functional currency is the U.S. dollar passes no rate.
 * The 965(b) groups have none; the 965(a) groups take their share.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-p-3): the dollar basis
 * of the PTEP distributed is the filer's stated answer for each distribution.
 * The instructions say only that the basis "is generally equal to the U.S.
 * dollar amount of E&P that the U.S. shareholder previously included in gross
 * income" (irs-5471-inst-2025::sec::part-ii-3::b01) and send the computation
 * to "Notice 88-71 ... for rules for computing section 986(c) gain or (loss)"
 * (::line-6::b01). The IRS Practice Unit INT-T-221 names two reasonable
 * methods, last in, first out (the 2006 proposed regulations) and a pool
 * (Notice 88-71), with $30 and $20 of gain in its example. The engine does
 * not pick a method; it reads the basis the shareholder's own accounts give,
 * because the method is the shareholder's, applied the same way each year.
 */
export function distributionExchangeGain(
  distribution: PtepDistribution,
  spotRate: UnitsPerDollar | undefined,
  section965aRecognized: number,
): number {
  if (GROUPS_WITHOUT_EXCHANGE_GAIN.includes(distribution.group)) return 0;
  const spotValue =
    spotRate === undefined
      ? distribution.functionalCurrency
      : dollarsFromForeign(distribution.functionalCurrency, spotRate);
  const gain = spotValue - distribution.dollarBasis;
  return SECTION_965A_GROUPS.includes(distribution.group) ? gain * section965aRecognized : gain;
}
