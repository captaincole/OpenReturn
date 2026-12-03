/*
 * The rules of the California RDP Adjustments Worksheet, as pure functions.
 * "(column A + column B) ± column C = column D"
 * (ftb-pub-737-2025::sec::instructions-for-column-d::b01): column C holds the
 * signed change, so column D is A + B + C on every line (DECISIONS.md,
 * schedule-rdp-2). The totals add the column's own lines
 * (::line-10-total::b01, ::line-26::b01, ::line-27-total::b01).
 *
 * Column C is figured on three lines, where a federal limit is figured again
 * for the couple with a function the engine already has: the capital loss
 * limit (line 7a), the taxable social security benefits (line 6b) and the
 * student loan interest deduction (line 21). Every other adjustment is stated
 * (facts/kinds/caRdp.ts).
 */

import type {
  RdpAdjustmentLine,
  RdpPartnerExclusions,
  RdpPartnerReturnValue,
} from "../../../facts/index.js";
import { PRINCIPAL_RESIDENCE_LIMIT_SEPARATE } from "../../../federal/982/lines.js";
import { studentLoanInterestDeduction } from "../../../federal/schedule-1/studentLoanInterest.js";
import { allowableLoss, form1040Line7a } from "../../../federal/schedule-d/lines.js";
import type { LineAmount } from "../../../lineAmount.js";
import { roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { FilingStatus } from "../../../values.js";
import { socialSecurityTaxable } from "../../../worksheets/socialSecurityBenefits.js";
import {
  SECTION_A_WAGES,
  SECTION_B_OTHER,
  SECTION_C_ADJUSTMENTS,
  SECTION_C_OTHER,
  statedLine,
  type RdpRow,
} from "./rows.js";

/*
 * joint: the California return is married/RDP filing jointly and column B is
 * the other partner's return. separate: a separate California return, or a
 * former RDP's single one: "no amount will be shown in column B"
 * (ftb-pub-737-2025::sec::column-b::b01).
 */
export type RdpMode = "joint" | "separate";

/* The answers inside the partner's fact that this return needs (resolveInfo.ts): each asked only then. */
export interface PartnerAsks {
  /* Either partner has social security benefits or student loan interest. */
  exclusions: boolean;
  /* Either partner paid student loan interest: whether each is someone's dependent. */
  claimedAsDependent: boolean;
}
export type RdpColumn = "a" | "b" | "c" | "d";

/*
 * The partner's own return has the single filer's capital loss limit:
 * "Capital losses are limited to $3,000"
 * (ftb-pub-737-2025::sec::instructions-for-california-rdp-adjustments-worksheet::b03).
 * A line 7a of ($3,000) may hide a larger loss, so the partner states line 16.
 */
export const PARTNER_CAPITAL_LOSS_LIMIT = 3000;

/* Line 10: "Add Section A, line 1z through line 7a, and Section B, line 1 through line 7, and line 9a" (::line-10-total::b01). */
export const LINE_10_PARTS = [
  "1z",
  "2b",
  "3b",
  "4b",
  "5b",
  "6b",
  "7a",
  "b1",
  "b2a",
  "b3",
  "b4",
  "b5",
  "b6",
  "b7",
  "b9a",
] as const;

/*
 * Social Security Benefits Worksheet line 6 and Student Loan Interest
 * Deduction Worksheet line 3: Schedule 1 lines 11 through 20, 23 and 25.
 */
export const WORKSHEET_ADJUSTMENTS = [
  "c11",
  "c12",
  "c13",
  "c14",
  "c15",
  "c16",
  "c17",
  "c18",
  "c19a",
  "c20",
  "c23",
  "c25",
] as const;

/* Social Security Benefits Worksheet line 3: Form 1040 lines 1z, 2b, 3b, 4b, 5b, 7a and 8. */
const SOCIAL_SECURITY_OTHER_INCOME = LINE_10_PARTS.filter((line) => line !== "6b");

export interface WorksheetInput {
  mode: RdpMode;
  californiaStatus: FilingStatus;
  /* Column A by line, and the 2a to 6a boxes: this filing's own return. */
  own: Readonly<Record<string, number | undefined>>;
  /* Form 1040 lines 9 and 11b of this filing: column A's lines 10 and 27 must equal them. */
  ownTotalIncome: number | undefined;
  ownAgi: number | undefined;
  /* This filing's gain or loss before the limit: Schedule D line 16, else Form 1040 line 7a; undefined waits. */
  ownNetCapital: number | undefined;
  /* This filing's 1098-E interest, cents kept. */
  ownStudentLoanInterest: number | undefined;
  /* Someone else claims this filing's taxpayer as a dependent (the 1098-E answer). */
  ownClaimedAsDependent?: boolean;
  /* This filing's Form 982 line 1e part of line 2 (qualified principal residence debt), cents kept. */
  ownPrincipalResidenceExcluded?: number;
  /* This filing's Forms 8815, 8839 and 4563 exclusions (0 without the form); undefined while one waits. */
  ownExclusions: RdpPartnerExclusions | undefined;
  partner: RdpPartnerReturnValue | undefined;
  stated: Partial<Record<RdpAdjustmentLine, number>>;
  /* The stated lines this filing must answer (resolveInfo.ts): column D waits for each. */
  required: readonly RdpAdjustmentLine[];
  partnerAsks?: PartnerAsks;
  /* Why the couple's line 6b or line 21 is not figured, when a reason applies. */
  socialSecurityGap?: string;
  studentLoanGap?: string;
  /* A separate return with no Form 8958: whether column A already holds this filing's half of the community income. */
  communityIncome?: "split" | "not_split" | "waits";
}

/*
 * "When RDPs file separate returns, each RDP reports ... One-half of the
 * community income" (ftb-pub-737-2025::sec::page-6-ftb-pub-737-2025::b02).
 * Lines 1a to 1d, 2b and 3b have no column C box, so the split is made on
 * the federal return, with Form 8958's items.
 */
export const COMMUNITY_INCOME_NOT_SPLIT =
  "A separate RDP return whose federal return reports this filing's own earnings in full: each partner reports half of the community income (FTB Pub. 737), and the engine splits it only from Form 8958's items. State each community property item (community_property.item.*) so this filing's federal return reports its half.";

/* A line's column amounts, read by line name ("1a", "b9a", "c27"). */
export type ColumnOf = (line: string) => number | undefined;

/*
 * An answer inside the partner's fact that the worksheet needs and that is
 * missing. The partner's student loan interest is asked on every joint
 * filing (0 is an answer): the couple's worksheet starts from "the total
 * interest you paid in 2025 on qualified student loans"
 * (irs-1040-inst-2025::sec::line-24e::b01), and a partner whose own phase-out
 * took the whole deduction prints no line 21.
 */
export function partnerAnswersMissing(
  partner: RdpPartnerReturnValue,
  asks: PartnerAsks = { exclusions: false, claimedAsDependent: false },
): boolean {
  const limitedLoss = partner.lines["7a"] === -PARTNER_CAPITAL_LOSS_LIMIT;
  return (
    (limitedLoss && partner.scheduleDLine16 === undefined) ||
    partner.studentLoanInterestPaid === undefined ||
    (asks.exclusions && partner.exclusions === undefined) ||
    (asks.claimedAsDependent && partner.claimedAsDependent === undefined)
  );
}

/* Line 9a: "Add line 8a through line 8z"; lines 8a, 8d and 8s are in parentheses, so they come off. */
function otherIncomeTotal(value: ColumnOf): number | undefined {
  const added = SECTION_B_OTHER.filter((row) => !row.subtracted).map((row) => value(row.line));
  const taken = SECTION_B_OTHER.filter((row) => row.subtracted).map((row) => value(row.line));
  if (sumOrBlank(...added, ...taken) === undefined) return undefined;
  return sum(...added) - sum(...taken);
}

/* The totals of one column: lines 1z, 9a, 10, 25, 26 and 27. Blank when no line feeds them. */
export function columnTotals(value: ColumnOf) {
  const line1z = sumOrBlank(...SECTION_A_WAGES.map((row) => value(row.line)));
  const b9a = otherIncomeTotal(value);
  const income = (line: string) => (line === "1z" ? line1z : line === "b9a" ? b9a : value(line));
  const b10 = sumOrBlank(...LINE_10_PARTS.map(income));
  const c25 = sumOrBlank(...SECTION_C_OTHER.map((row) => value(row.line)));
  const c26 = sumOrBlank(...SECTION_C_ADJUSTMENTS.map((row) => value(row.line)), c25);
  const c27 = b10 === undefined && c26 === undefined ? undefined : sum(b10) - sum(c26);
  return { "1z": line1z, b9a, b10, c25, c26, c27 };
}

export type ColumnTotals = ReturnType<typeof columnTotals>;

/* A column read that also answers the totals (lines 1z, 9a and 25), for the worksheets of lines 6b and 21. */
export function withTotals(value: ColumnOf): ColumnOf {
  const totals = columnTotals(value);
  return (line) => (line in totals ? totals[line as keyof ColumnTotals] : value(line));
}

/*
 * The adjustment the couple states for a line: every stated row, and lines 6b
 * and 21 on a separate return.
 *
 * DECISION (2026-11-29, by the author, schedule-rdp-1): a stated adjustment is
 * the signed change to the line, so on a Section C line a smaller deduction is
 * negative. Text A, line 20: "Enter the adjustment amount on line 20, column C,
 * as a positive amount" (ftb-pub-737-2025::sec::line-20::b01), with the example
 * "($5,000) $0 $5,000 $0" (::section-c-3::b01). Text B, the form's arithmetic:
 * line 26 adds lines 11 to 25 in column D and line 27 subtracts it from line 10
 * (::line-26::b01, ::line-27-total::b01), and line 17 enters a smaller
 * deduction "as a negative amount" (::line-17::b01). The engine follows Text B:
 * the form's arithmetic wins over a sentence that breaks it.
 */
export function statedAdjustment(input: WorksheetInput, row: RdpRow): number | undefined {
  if (row.line === "b8c" && input.mode === "separate") return principalResidenceExcess(input);
  const figured = row.columnC === "socialSecurity" || row.columnC === "studentLoan";
  if (row.columnC === "stated" || (figured && input.mode === "separate")) {
    return input.stated[statedLine(row.line)];
  }
  return undefined;
}

/*
 * Line 8c on a separate return: "if you excluded more than $375,000 on your
 * federal tax return, your federal AGI for California purposes is increased by
 * the amount which exceeds $375,000"
 * (ftb-pub-737-2025::sec::mortgage-forgiveness-debt-relief-act::b01). The
 * exclusion is this filing's Form 982 line 1e part of line 2, so the engine
 * figures it (law audit schedule-rdp-F15). Jointly the couple's $750,000 limit
 * needs the partner's exclusion, which no line of the partner's return shows,
 * so the couple states it (required.ts).
 */
function principalResidenceExcess(input: WorksheetInput): number | undefined {
  const excess =
    roundDollars(sum(input.ownPrincipalResidenceExcluded)) - PRINCIPAL_RESIDENCE_LIMIT_SEPARATE;
  return excess > 0 ? excess : undefined;
}

/* Column D waits: this filing's return, the partner's return or a required answer is not in yet. */
export function worksheetWaits(input: WorksheetInput): boolean {
  if (input.ownAgi === undefined || input.ownTotalIncome === undefined) return true;
  if (input.ownNetCapital === undefined || input.communityIncome === "waits") return true;
  const partnerWaits =
    !input.partner ||
    partnerAnswersMissing(input.partner, input.partnerAsks) ||
    input.ownExclusions === undefined ||
    (input.partnerAsks?.claimedAsDependent === true && input.ownClaimedAsDependent === undefined);
  if (input.mode === "joint" && partnerWaits) return true;
  return input.required.some((line) => input.stated[line] === undefined);
}

/* Column A's totals against Form 1040 lines 9 and 11b: a difference is a line the worksheet does not copy. */
export function ownColumnGap(input: WorksheetInput, own: ColumnTotals): Unsupported | undefined {
  if (input.ownTotalIncome === undefined || input.ownAgi === undefined) return undefined;
  if (sum(own.b10) === input.ownTotalIncome && sum(own.c27) === input.ownAgi) return undefined;
  return unsupported(
    `Column A adds to total income $${sum(own.b10)} and AGI $${sum(own.c27)}, but this filing's Form 1040 shows line 9 $${input.ownTotalIncome} and line 11b $${input.ownAgi}: a line of the return is not on the worksheet, or is a gap.`,
  );
}

/* Column B's line 27 against the partner's stated AGI. */
export function partnerColumnGap(
  input: WorksheetInput,
  partner: ColumnTotals,
): Unsupported | undefined {
  if (input.mode !== "joint" || !input.partner) return undefined;
  if (sum(partner.c27) === input.partner.adjustedGrossIncome) return undefined;
  return unsupported(
    `The partner's stated lines add to AGI $${sum(partner.c27)}, but the partner's stated federal AGI (Form 1040 line 11b) is $${input.partner.adjustedGrossIncome}: a line of the partner's return is missing or wrong.`,
  );
}

/*
 * Line 7a, column D: the couple's gain or loss with the limit of the
 * California status. "The capital loss deduction for RDPs who file jointly is
 * limited to $3,000 ($1,500 if you are an RDP filing separately)"
 * (ftb-pub-737-2025::sec::line-7a::b01). A stated adjustment (a home sale
 * exclusion, ::line-7a::b02) changes the gain before the limit.
 */
export function capitalGainOrLoss(input: WorksheetInput): number | undefined {
  const partner = input.mode === "joint" ? input.partner : undefined;
  const partnerNet = partner ? (partner.scheduleDLine16 ?? partner.lines["7a"]) : undefined;
  const stated = input.stated["7a"];
  if (input.own["7a"] === undefined && partnerNet === undefined && stated === undefined) {
    return undefined;
  }
  const net = sum(input.ownNetCapital, partnerNet, stated);
  return form1040Line7a(net, allowableLoss(net, input.californiaStatus));
}

/*
 * Line 6b, column D on a joint return: "calculate the taxable benefit amount
 * using the Social Security Benefits Worksheet found in the federal Form 1040
 * instructions" (ftb-pub-737-2025::sec::line-3b::b03), on the couple's
 * amounts: benefits from both line 6a boxes, the other income and the
 * adjustments from column D, tax-exempt interest from both line 2a boxes.
 * With an exclusion on either return, the 1040 instructions send the couple to
 * Pub. 915 Worksheet 1 (irs-1040-inst-2025::sec::use-the-social-security-benefits::b01):
 * the same worksheet, with Schedule B line 2 in place of line 2b on its line
 * 3 (Form 8815) and the excluded adoption benefits and American Samoa income
 * on its line 5 (irs-pub-915-2025::sec::filled-in-worksheet-1-figuring-your-taxable-benefits-2::b01,
 * b02). Both add to the worksheet's line 6, so they join the other income
 * here (law audit schedule-rdp-F7).
 */
export function socialSecurityLine(input: WorksheetInput, columnD: ColumnOf): LineAmount {
  const benefits = sum(input.own["6a"], input.partner?.lines["6a"]);
  if (benefits <= 0) return sumOrBlank(input.own["6b"], input.partner?.lines["6b"]);
  if (input.socialSecurityGap) return unsupported(input.socialSecurityGap);
  const exclusions = [input.ownExclusions, input.partner?.exclusions];
  return socialSecurityTaxable({
    benefits,
    otherIncome: sum(
      ...SOCIAL_SECURITY_OTHER_INCOME.map(columnD),
      ...exclusions.map((each) => each?.savingsBondInterest),
      ...exclusions.map((each) => each?.adoptionBenefits),
      ...exclusions.map((each) => each?.americanSamoa),
    ),
    taxExemptInterest: sum(input.own["2a"], input.partner?.lines["2a"]),
    adjustments: sum(...WORKSHEET_ADJUSTMENTS.map(columnD)),
    filingStatus: input.californiaStatus,
  }).taxable;
}

/*
 * Line 21, column D on a joint return: "Use the Student Loan Interest
 * Deduction Worksheet in the federal Schedule 1 (Form 1040) instructions"
 * (ftb-pub-737-2025::sec::line-21::b01), on both partners' interest, with
 * column D's line 10 and adjustments as the worksheet's lines 2 and 3.
 *
 * DECISION (2026-11-29, by the author, schedule-rdp-4): the phase-out ratio
 * keeps all its places. The worksheet's line 7: "Enter the result as a decimal
 * (rounded to at least three places)" (irs-1040-inst-2025::sec::line-24e::b02)
 * allows three places or more. The engine uses the full ratio, as Schedule 1
 * line 21 does with the same function, so one rule figures both returns.
 */
export function studentLoanLine(input: WorksheetInput, columnD: ColumnOf): LineAmount {
  const interestPaid = sum(input.ownStudentLoanInterest, input.partner?.studentLoanInterestPaid);
  if (interestPaid <= 0) return sumOrBlank(input.own.c21, input.partner?.lines.c21);
  // "You, or your spouse if filing jointly, aren't claimed as a dependent" (law audit schedule-rdp-F21).
  if (input.ownClaimedAsDependent === true || input.partner?.claimedAsDependent === true) return 0;
  if (input.studentLoanGap) return unsupported(input.studentLoanGap);
  return roundDollars(
    studentLoanInterestDeduction({
      interestPaid,
      totalIncome: sum(columnD("b10")),
      otherAdjustments: sum(...WORKSHEET_ADJUSTMENTS.map(columnD)),
      // Pub. 970 Worksheet 4-1 adds Form 4563 line 15 of either partner.
      americanSamoaExcluded: sum(
        input.ownExclusions?.americanSamoa,
        input.partner?.exclusions?.americanSamoa,
      ),
      jointReturn: input.californiaStatus === "married_filing_jointly",
    }),
  );
}
