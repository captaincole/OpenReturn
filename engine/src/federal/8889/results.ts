/*
 * Every line of each Form 8889, figured from the holders' answers. The
 * bindings print one copy (spec.ts copies: one form for each spouse with an
 * HSA, irs-8889-inst-2025::sec::specific-instructions::b01); Schedules 1 and 2
 * and Schedule CA take the total of all copies ("Combine the amounts on line
 * 13 of both Forms 8889", ::how-to-complete-part-i::b01). The engine
 * evaluates only the first copy, so a receiving line reads these functions,
 * not the evaluated fields. Block ids are in irs-8889-inst-2025 unless named.
 */

import { isUnsupported, type LineAmount } from "../../lineAmount.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { archerSpouseSelfOnly, files8853, form8853Total } from "../8853/results.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8889FilingInfo, HsaHolder } from "./filingInfo.js";
import {
  familyEveryMonth,
  lastMonthRuleExcess,
  LIMITS_2024,
  line21Tax,
  line3Limit,
  line6Split,
  line7Additional,
  partYear,
  type CoverageYear,
} from "./lines.js";
import { line16Of, partTwo } from "./partTwo.js";
import type { Form8889 } from "./types.js";

/* Each line's value, unsupported(reason) for a case the engine does not handle, or absent (blank). */
export type Form8889Lines = { [K in keyof Form8889]?: Form8889[K] | Unsupported };

const MONTHS_NOT_ALIGNED = unsupported(
  "One spouse has family coverage for part of 2025 and the other has self-only months: which months overlap is not stated, so the family-coverage rule (irs-8889-inst-2025::sec::line-3::b01, rule 1) cannot be applied month by month.",
);
const SPOUSE_ARCHER_MSA = unsupported(
  "Form 8853 does not split its lines 1 and 2 by spouse, so the spouse's Form 8889 line 4 is not figured.",
);
const EQUAL_SPLIT = 50;
const MONTHS_IN_YEAR = 12;
const PERCENT = 100;

const isNumber = (value: unknown): value is number => typeof value === "number";
const married = (info: Form8889FilingInfo) =>
  info.filingStatus === "married_filing_jointly" ||
  info.filingStatus === "married_filing_separately";

export const files8889 = (info: Form8889FilingInfo): boolean =>
  info.mustFile?.["form-8889"]?.value === true;

/* The holder of the copy being evaluated: copy 0 is the first holder. */
export function holderOfCopy(info: Form8889FilingInfo): HsaHolder | undefined {
  return info.hsaHolders?.[info.form8889CopyIndex ?? 0];
}

const otherHolder = (info: Form8889FilingInfo, holder: HsaHolder) =>
  info.filingStatus === "married_filing_jointly"
    ? info.hsaHolders?.find((each) => each.owner !== holder.owner)
    : undefined;

/* Of the coverage months, the family months: all of line 1's type unless the coverage changed. */
function familyMonthsOf(holder: HsaHolder, months: number): number {
  const allOfType = holder.coverageType === "family" ? months : 0;
  return Math.min(months, atLeast(0, holder.familyCoverageMonths ?? allOfType));
}

/*
 * Whether the last-month rule applies: eligible all 12 months, the person was
 * eligible on December 1 (::line-3::b01, rules 3 and 4); with fewer months,
 * the stated answer; undefined while it is missing (missing.ts asks).
 *
 * DECISION (2026-12-02, by the author, 8889-2): the instructions make the
 * last-month rule the person's choice, "You may consider yourself an
 * 'eligible individual' for the entire year if you are an eligible individual
 * on the 1st day of the last month of the tax year" (::who-must-file::b02);
 * the statute says the person "shall be treated" as eligible for every month
 * (usc-26-2025::sec::s223::b-8-A). The engine follows the form's
 * instructions: hsa.eligible_on_december_1 is true when the person was
 * eligible on December 1 and uses the rule, and it is asked, never assumed,
 * because the rule brings the testing period (::who-must-file::b02).
 */
function lastMonthRuleOf(holder: HsaHolder): boolean | undefined {
  const months = holder.coverageMonths;
  if (months === undefined) return undefined;
  return partYear(months) ? holder.eligibleOnDecember1 : months >= MONTHS_IN_YEAR;
}

/*
 * The December 1 coverage must be asked: the rule applies, the coverage
 * changed, and line 1 is family, which is either the December 1 coverage or
 * the plan in effect longer (::line-1::b01). Line 1 self-only means no family
 * coverage on December 1.
 */
export function asksDecemberCoverage(holder: HsaHolder): boolean {
  const months = holder.coverageMonths;
  if (months === undefined || holder.coverageType !== "family") return false;
  const familyMonths = familyMonthsOf(holder, months);
  return lastMonthRuleOf(holder) === true && familyMonths > 0 && familyMonths < months;
}

/* The person's own year, before the spouse's family coverage is applied; undefined while it waits. */
function ownYear(info: Form8889FilingInfo, holder: HsaHolder): CoverageYear | undefined {
  const { coverageType, coverageMonths, age55 } = holder;
  const lastMonthRule = lastMonthRuleOf(holder);
  if (coverageType === undefined || coverageMonths === undefined || age55 === undefined) {
    return undefined;
  }
  if (lastMonthRule === undefined) return undefined;
  const december = asksDecemberCoverage(holder) ? holder.decemberCoverageType : coverageType;
  if (lastMonthRule && december === undefined) return undefined;
  return {
    eligibleMonths: coverageMonths,
    familyMonths: familyMonthsOf(holder, coverageMonths),
    decemberCoverage: lastMonthRule ? december : undefined,
    age55,
    married: married(info),
  };
}

/*
 * The year the Line 3 chart reads: "if you and your spouse are both eligible
 * individuals and either of you has an HDHP with family coverage, you both are
 * treated as having only the family coverage plan" (::how-to-complete-part-i::b01).
 */
export function coverageYearOf(
  info: Form8889FilingInfo,
  holder: HsaHolder,
): CoverageYear | Unsupported | undefined {
  const year = ownYear(info, holder);
  const other = otherHolder(info, holder);
  const otherYear = other && ownYear(info, other);
  if (!year || !otherYear || otherYear.eligibleMonths <= 0 || year.eligibleMonths <= 0) {
    return year;
  }
  if (familyEveryMonth(otherYear)) {
    const december = year.decemberCoverage && "family";
    return { ...year, familyMonths: year.eligibleMonths, decemberCoverage: december };
  }
  const otherHasFamily = otherYear.familyMonths > 0;
  return otherHasFamily && year.familyMonths < year.eligibleMonths ? MONTHS_NOT_ALIGNED : year;
}

/*
 * Line 6: this person's share of the family limit (0 to 1), "divide the
 * amount on line 5 equally between you and your spouse, unless you both agree
 * on a different allocation" (::line-6::b01). Undefined: no split (no family
 * month, or no spouse with an HSA). "waits": the answer is missing.
 */
export function familyShareOf(
  info: Form8889FilingInfo,
  holder: HsaHolder,
  year: CoverageYear,
): number | "waits" | undefined {
  if (year.familyMonths <= 0 && year.decemberCoverage !== "family") return undefined;
  let taxpayerPercent: number | undefined;
  if (info.filingStatus === "married_filing_jointly") {
    const other = otherHolder(info, holder);
    if (other === undefined || other.coverageMonths === 0) return undefined;
    if (other.coverageMonths === undefined) return "waits";
    taxpayerPercent = info.hsaFamilyLimitShare ?? EQUAL_SPLIT;
  } else if (info.filingStatus === "married_filing_separately") {
    if (info.hsaFamilyLimitShare === undefined) return "waits";
    taxpayerPercent = info.hsaFamilyLimitShare;
  } else return undefined;
  const taxpayerShare = Math.min(1, atLeast(0, taxpayerPercent / PERCENT));
  return holder.owner === "taxpayer" ? taxpayerShare : 1 - taxpayerShare;
}

/*
 * MANUAL EDIT: line 4 = "Amount you and your employer contributed to your
 * Archer MSAs for 2025 from Form 8853, lines 1 and 2", and the spouse's Archer
 * MSAs only "If you or your spouse had family coverage under an HDHP" (the 8889
 * form; irs-pub-969-2025::sec::limit-on-contributions::b06). The spouse's
 * self-only Archer MSA with a self-only HSA reduces nothing. Blank when no
 * Form 8853 files: "Before you begin: Complete Form 8853 ... if required".
 */
function line4(info: Form8889FilingInfo, holder: HsaHolder): LineAmount {
  if (!files8853(info)) return undefined;
  if (holder.owner === "spouse") return SPOUSE_ARCHER_MSA;
  if (archerSpouseSelfOnly(info) && holder.coverageType === "self-only") return 0;
  return form8853Total(info, [
    "0.line.1_employer_contributions",
    "0.line.2_archer_msa_contributions",
  ]);
}

/* Line 6: line 5, or this person's share of it when the family limit is split. */
function splitLine6(
  info: Form8889FilingInfo,
  holder: HsaHolder,
  year: CoverageYear,
  line5: number,
  archer: LineAmount,
): number | undefined {
  const share = familyShareOf(info, holder, year);
  if (share === undefined) return line5;
  if (share === "waits") return undefined;
  return line6Split(line5, isNumber(archer) ? archer : 0, year, share);
}

/* Lines 3 to 8: the limit. A line that is not a number passes on to the lines after it. */
function contributionLimit(info: Form8889FilingInfo, holder: HsaHolder): Form8889Lines {
  const year = coverageYearOf(info, holder);
  const line3 = isUnsupported(year) || year === undefined ? year : line3Limit(year);
  const archer = line4(info, holder);
  const line5 = !isNumber(line3)
    ? line3
    : isUnsupported(archer)
      ? archer
      : atLeast(0, line3 - (archer ?? 0));
  const coverage = isUnsupported(year) ? undefined : year;
  const line6 =
    coverage && isNumber(line5) ? splitLine6(info, holder, coverage, line5, archer) : line5;
  const line7 = coverage && line7Additional(coverage);
  return {
    "0.line.3_annual_hsa_contribution_limit": line3,
    "0.line.4_archer_msa_contributions": archer,
    "0.line.5_subtract_line4_from_line3": line5,
    "0.line.6_adjusted_limit_separate_hsa": line6,
    "0.line.7_additional_contribution_age_55": line7,
    "0.line.8_add_lines_6_and_7": isNumber(line6) ? sum(line6, line7) : line6,
  };
}

/* Line 1: the coverage as treated (family when the spouse's family plan covers every month). */
function line1Coverage(info: Form8889FilingInfo, holder: HsaHolder) {
  const year = coverageYearOf(info, holder);
  if (holder.coverageType === undefined) return undefined;
  const treatedFamily =
    year !== undefined && !isUnsupported(year) && year.eligibleMonths > 0 && familyEveryMonth(year);
  return treatedFamily ? "family" : holder.coverageType;
}

/* Part I. */
function partOne(info: Form8889FilingInfo, holder: HsaHolder): Form8889Lines {
  const limit = contributionLimit(info, holder);
  const line2 = roundDollars(holder.ownContributions);
  const line8 = limit["0.line.8_add_lines_6_and_7"];
  const line9 = holder.employerGap
    ? unsupported(holder.employerGap)
    : roundDollars(holder.employerContributions);
  const line10 = roundDollars(holder.fundingDistribution);
  const line11 = isUnsupported(line9) ? line9 : sum(line9, line10);
  const line12 = !isNumber(line8)
    ? line8
    : isUnsupported(line11)
      ? line11
      : atLeast(0, line8 - line11);
  const coverage = line1Coverage(info, holder);
  /* A gap on line 12 is a gap on line 13, so Schedule 1 line 13 never adds a partial total. */
  const line13 = isUnsupported(line12)
    ? line12
    : isNumber(line2) && isNumber(line12)
      ? Math.min(line2, line12)
      : undefined;
  return {
    "0.line.1_self_only_coverage": coverage === "self-only" ? true : undefined,
    "0.line.1_family_coverage": coverage === "family" ? true : undefined,
    "0.line.2_hsa_contributions": line2,
    ...limit,
    "0.line.9_employer_contributions": line9,
    "0.line.10_qualified_hsa_funding_distributions": line10,
    "0.line.11_add_lines_9_and_10": line11,
    "0.line.12_subtract_line11_from_line8": line12,
    "0.line.13_hsa_deduction": line13,
  };
}

/* Line 18: the 2024 contributions the last-month rule allowed, less the 2024 limit refigured (::line-18::b01). */
function line18(holder: HsaHolder): LineAmount {
  if (holder.lastMonthRuleFailureGap) return unsupported(holder.lastMonthRuleFailureGap);
  const failure = holder.lastMonthRuleFailure;
  if (failure === undefined) return undefined;
  if (holder.age55In2024 === undefined) return undefined;
  const excess = lastMonthRuleExcess(
    {
      ...failure,
      familyShare: Math.min(1, atLeast(0, (failure.familyLimitShare ?? PERCENT) / PERCENT)),
      age55: holder.age55In2024,
    },
    LIMITS_2024,
  );
  return roundDollars(excess);
}

/* Part III. */
function partThree(holder: HsaHolder): Form8889Lines {
  const failure = line18(holder);
  const line19 = roundDollars(holder.fundingDistributionFailure);
  if (isUnsupported(failure)) {
    return { "0.line.18_last_month_rule": failure, "0.line.20_total_income": failure };
  }
  const line20 = sum(failure, line19);
  return {
    "0.line.18_last_month_rule": failure,
    "0.line.19_qualified_hsa_funding_distribution": line19,
    "0.line.20_total_income": line20,
    "0.line.21_additional_tax_10pct": line21Tax(line20),
  };
}

/* Every line of one holder's Form 8889. */
export function form8889Lines(info: Form8889FilingInfo, holder: HsaHolder): Form8889Lines {
  return {
    "0.header.taxpayer_name": namesOnReturn(info),
    "0.header.hsa_beneficiary_ssn": holder.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN,
    ...partOne(info, holder),
    ...partTwo(holder),
    ...partThree(holder),
  };
}

/* The lines of the copy being evaluated; empty when no holder files. */
export function linesOfCopy(info: Form8889FilingInfo): Form8889Lines {
  const holder = holderOfCopy(info);
  return holder ? form8889Lines(info, holder) : {};
}

/*
 * One line added over every Form 8889 of the return: the first copy's gap
 * when a copy has one, else the sum of the numbers (0 with none, as the
 * receiving lines added them before the spouse's copy existed).
 */
export function sumOverCopies(
  info: Form8889FilingInfo,
  field: keyof Form8889,
): number | Unsupported {
  if (!files8889(info)) return 0;
  const values = (info.hsaHolders ?? []).map((holder) => form8889Lines(info, holder)[field]);
  const gap = values.find(isUnsupported);
  return gap ?? sum(...values);
}

/*
 * Whether Form 8889 puts a tax on Schedule 2 (lines 17c and 17d, from lines
 * 17b and 21): true with a tax above 0 on a copy, undefined while line 17b
 * waits for an answer, else false. Lines 17b and 21 do not read Part I, so the
 * resolver's holders settle them.
 */
export function form8889ReachesSchedule2(info: Form8889FilingInfo): boolean | undefined {
  if (!files8889(info)) return false;
  const copies = (info.hsaHolders ?? []).map((holder) => ({
    lines: form8889Lines(info, holder),
    taxable: line16Of(holder),
  }));
  const taxes = copies.flatMap(({ lines }) => [
    lines["0.line.17b_additional_20pct_tax"],
    lines["0.line.21_additional_tax_10pct"],
  ]);
  if (taxes.some((tax) => isUnsupported(tax) || (isNumber(tax) && tax > 0))) return true;
  const waits = copies.some(
    ({ lines, taxable }) =>
      taxable > 0 &&
      lines["0.line.17a_exception_to_additional_tax"] === undefined &&
      lines["0.line.17b_additional_20pct_tax"] === undefined,
  );
  return waits ? undefined : false;
}

/* Like sumOverCopies, but blank when the line is blank on every copy (Schedule 2 lines 17c, 17d). */
export function totalOverCopies(
  info: Form8889FilingInfo,
  field: keyof Form8889,
): number | Unsupported | undefined {
  if (!files8889(info)) return undefined;
  const values = (info.hsaHolders ?? []).map((holder) => form8889Lines(info, holder)[field]);
  if (values.every((value) => value === undefined)) return undefined;
  return sumOverCopies(info, field);
}
