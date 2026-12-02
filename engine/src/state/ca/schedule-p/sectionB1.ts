/*
 * Schedule P (540) Part III, Section B1, "Credits that reduce net tax and have
 * no carryover provisions": line 12 (joint custody head of household, code
 * 170), line 13 (dependent parent, code 173), line 14 (senior head of
 * household, code 163) and line 15 (nonrefundable renter's credit). "If you
 * have any of the credits listed in this section, complete column (a) through
 * column (c) for each credit in the order listed"
 * (ca-540-sched-p-inst-2025::sec::section-b1-instructions::b01). Column (a) is
 * the credit from its worksheet in the Form 540 instructions; column (b) the
 * smaller of column (a) and the previous line's column (c), line 11's for line
 * 12; column (c) that balance less column (b)
 * (::column-a-through-column-d-instructions::b01; 3804-cr/lines.ts).
 *
 * Form 540 takes column (b): lines 12 to 14 on lines 43 to 45 and line 15 on
 * line 46 (::how-to-claim-your-credits::b01). Without Schedule P (540), Form
 * 540 takes each credit up to the tax left after line 40 and the credits
 * before it (householdCreditsOnReturn, rentersCreditOnReturn below).
 */

import { atLeast, numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { FilingStatus } from "../../../values.js";
import { scheduleCreditRow, type CreditRow } from "../3804-cr/lines.js";
import {
  RENTERS_CREDIT_AGI_LIMIT_OTHER,
  RENTERS_CREDIT_AGI_LIMIT_SINGLE,
  rentersCredit,
} from "../540-2ez/rentersCredit.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { jointCustodyCredit, seniorHouseholdCredit } from "./lines.js";

type ReadField = (fieldId: string) => unknown;

export const SECTION_B1_LINES = [12, 13, 14, 15] as const;
export type SectionB1Line = (typeof SECTION_B1_LINES)[number];

/* One line's credit: column (a), null with no credit taken, a gap, or undefined while it waits. */
type LineCredit = number | null | Unsupported | undefined;
type LineRow = CreditRow | null | Unsupported | undefined;

const LINE_35 = "form-540.line.35_total_tax_after_credits";
const LINE_19 = "form-540.line.19_taxable_income";
const LINE_17 = "form-540.line.17_ca_agi";
const LINE_40 = "form-540.line.40_child_dependent_care_credit";

/* The code and name of each line's credit, as the form prints them. */
export const SECTION_B1_CREDITS: Record<SectionB1Line, { code: string; name: string }> = {
  12: { code: "170", name: "Joint Custody HOH" },
  13: { code: "173", name: "Dependent Parent" },
  14: { code: "163", name: "Senior HOH" },
  15: { code: "", name: "Nonrefundable Renter's Credit" },
};

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "On Form 540NR these credits are figured on Form 540NR lines 51 to 53 and 61 with the California percentage, which the engine does not figure; Schedule P (540NR) does not take them from Schedule P (540)'s rule.",
);

/*
 * Line 15 with no qualification record: the renter's credit is asked on Form
 * 540 2EZ only, so a Form 540 return within the income limit does not know
 * whether it applies. Form 540 line 46 takes this line when Schedule P (540)
 * is completed; without it, no record leaves line 46 blank (540/rentersCredit.ts).
 */
export const NO_RENTERS_RECORD = unsupported(
  "Nonrefundable Renter's Credit eligibility requires income limits, rent paid, landlord details, and rental address data — no fact ingestion path or scenario built for this yet.",
);

/* What the household credits' filing status tests read; Form 540NR lines 51 and 52 run them too. */
type HouseholdClaimInfo = Pick<
  SchedulePFilingInfo,
  "caHouseholdCredits" | "californiaFilingStatus" | "filingStatus"
>;

const statusOf = (info: HouseholdClaimInfo): FilingStatus | undefined =>
  info.californiaFilingStatus ?? info.filingStatus;

const files540NR = (info: SchedulePFilingInfo) => info.mustFile?.["form-540nr"]?.value === true;

/* Any household credit stated as claimed (lines 12 to 14). */
export const claimsHouseholdCredit = (info: SchedulePFilingInfo) => {
  const claim = info.caHouseholdCredits;
  return (
    claim?.jointCustodyHeadOfHousehold === true ||
    claim?.dependentParent === true ||
    claim?.seniorHeadOfHousehold === true
  );
};

/*
 * Line 12: "You may not claim this credit if you used the married/RDP filing
 * jointly, head of household, or qualifying surviving spouse/RDP filing status"
 * (ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b01).
 * Line 13: only "the married/RDP filing separately filing status", and "If you
 * qualify for the Credit for Joint Custody Head of Household and the Credit for
 * Dependent Parent, claim only one" (::credit-for-dependent-parent-code-173::b01):
 * both use one worksheet, so they are equal, and the engine takes line 12.
 */
export function claimsJointCustody(info: HouseholdClaimInfo): boolean {
  const status = statusOf(info);
  return (
    info.caHouseholdCredits?.jointCustodyHeadOfHousehold === true &&
    (status === "single" || status === "married_filing_separately")
  );
}

export function claimsDependentParent(info: HouseholdClaimInfo): boolean {
  return (
    info.caHouseholdCredits?.dependentParent === true &&
    statusOf(info) === "married_filing_separately" &&
    !claimsJointCustody(info)
  );
}

const positiveOrNull = (amount: number): number | null => (amount > 0 ? amount : null);

/* Lines 12 and 13: the worksheet on Form 540 line 35. */
function custodyWorksheet(read: ReadField, claimed: boolean): LineCredit {
  if (!claimed) return null;
  const line35 = numberOrBlank(read(LINE_35));
  return line35 === undefined ? undefined : positiveOrNull(jointCustodyCredit(line35));
}

/* Line 14: the worksheet on Form 540 line 19, with the AGI limit on line 17. */
function seniorWorksheet(read: ReadField, info: SchedulePFilingInfo): LineCredit {
  if (info.caHouseholdCredits?.seniorHeadOfHousehold !== true) return null;
  const line19 = numberOrBlank(read(LINE_19));
  const agi = numberOrBlank(read(LINE_17));
  if (line19 === undefined || agi === undefined) return undefined;
  return positiveOrNull(seniorHouseholdCredit(line19, agi));
}

/*
 * Line 15: the Nonrefundable Renter's Credit Qualification Record, as Form 540
 * 2EZ figures it (540-2ez/rentersCredit.ts), with Form 540 line 17 for the
 * California AGI of question 2. A married/RDP filing separately return takes
 * the single amounts: "$53,994 or less if single or married/RDP filing
 * separately" (the Form 540NR record, ca-540nr-booklet-2025::sec::franchise-tax-board::b05;
 * the Form 540 record is not in the corpus, QUESTIONS.md).
 */
function rentersWorksheet(read: ReadField, info: SchedulePFilingInfo): LineCredit {
  const status = statusOf(info);
  const agi = numberOrBlank(read(LINE_17));
  if (status === undefined || agi === undefined) return undefined;
  const twoEzStatus = status === "married_filing_separately" ? "single" : status;
  const record = info.caRentersCreditRecord;
  if (record === undefined) {
    const limit =
      twoEzStatus === "single" ? RENTERS_CREDIT_AGI_LIMIT_SINGLE : RENTERS_CREDIT_AGI_LIMIT_OTHER;
    return agi > limit ? null : NO_RENTERS_RECORD;
  }
  const outcome = rentersCredit({
    status: twoEzStatus,
    fullYearResident: true,
    line16: agi,
    claimable: info.caRentersClaimable === true,
    record,
  });
  if (outcome === "waiting") return undefined;
  return outcome === "none" ? null : positiveOrNull(outcome);
}

/* Column (a) of each line. On a Form 540NR return a claimed credit is a gap. */
export function sectionB1Credits(
  read: ReadField,
  info: SchedulePFilingInfo,
): Record<SectionB1Line, LineCredit> {
  if (files540NR(info)) {
    const claimed = claimsHouseholdCredit(info) || info.caRentersCreditRecord !== undefined;
    const each = claimed ? NONRESIDENT_RETURN : null;
    return { 12: each, 13: each, 14: each, 15: each };
  }
  return {
    12: custodyWorksheet(read, claimsJointCustody(info)),
    13: custodyWorksheet(read, claimsDependentParent(info)),
    14: seniorWorksheet(read, info),
    15: rentersWorksheet(read, info),
  };
}

/*
 * Each line's row, in order, from the balance before line 12. A line with no
 * credit passes the balance on; a gap is not taken and passes it on; a line
 * that waits makes the lines after it wait.
 *
 * DECISION (2026-12-01, by the author, schedule-p-1): Section B1 takes its
 * credits before the business credits of Section B2, in the form's line order.
 * - The form and its instructions: "If your credits are taken in more than one
 *   section, complete each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01), and Section B1
 *   (lines 12 to 15) comes before Section B2 (lines 16 to 19).
 * - The business credit limitation: the renter's, joint custody head of
 *   household, dependent parent and senior head of household credits "are
 *   required to be applied after any business credits are applied"
 *   (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01; so
 *   does R&TC 17039.4(j), ca-rtc-2025::sec::s17039.4::j).
 * The engine follows the form's lines, as it already does for line 5 before
 * Section A2 and the renter's credit before Section B2 (540/creditBalance.ts).
 */
export function sectionB1Rows(
  credits: Record<SectionB1Line, LineCredit>,
  opening: number | undefined,
): Record<SectionB1Line, LineRow> {
  const rows = {} as Record<SectionB1Line, LineRow>;
  let balance = opening;
  for (const line of SECTION_B1_LINES) {
    const credit = credits[line];
    if (credit === null || isGap(credit)) {
      rows[line] = credit;
      continue;
    }
    if (credit === undefined || balance === undefined) {
      rows[line] = undefined;
      balance = undefined;
      continue;
    }
    const row = scheduleCreditRow(credit, balance);
    rows[line] = row;
    balance = row.balance;
  }
  return rows;
}

const filesScheduleP = (info: SchedulePFilingInfo) => info.mustFile?.["schedule-p"]?.value === true;

/* Schedule P (540) column (b) of each line, as Form 540 reads it. */
const USED_FIELD: Record<SectionB1Line, string> = {
  12: "schedule-p.2.part3.12_joint_custody_hoh_credit_used_col_b",
  13: "schedule-p.2.part3.13_dependent_parent_credit_used_col_b",
  14: "schedule-p.2.part3.14_senior_hoh_credit_used_col_b",
  15: "schedule-p.2.part3.15_renters_credit_used_col_b",
};

/*
 * The credits Form 540 takes from Section B1, by line: Schedule P (540)
 * column (b) when it is completed; without it, the same rows from Form 540
 * line 35 less line 40 (Section A1 is the only section before B1 that a return
 * with no Schedule P (540) can use). A line with no credit is null.
 */
function usedOnReturn(
  read: ReadField,
  info: SchedulePFilingInfo,
): Record<SectionB1Line, LineCredit> {
  const credits = sectionB1Credits(read, info);
  if (filesScheduleP(info)) {
    const used = (line: SectionB1Line): LineCredit => {
      const credit = credits[line];
      if (credit === null || credit === undefined || isGap(credit)) return credit;
      return numberOrBlank(read(USED_FIELD[line]));
    };
    return { 12: used(12), 13: used(13), 14: used(14), 15: used(15) };
  }
  const line35 = numberOrBlank(read(LINE_35));
  const line40 = numberOrBlank(read(LINE_40)) ?? 0;
  const rows = sectionB1Rows(
    credits,
    line35 === undefined ? undefined : atLeast(0, line35 - line40),
  );
  const used = (line: SectionB1Line): LineCredit => {
    const row = rows[line];
    return row === null || row === undefined || isGap(row) ? row : row.used;
  };
  return { 12: used(12), 13: used(13), 14: used(14), 15: used(15) };
}

/*
 * Form 540 lines 43 to 45: the credits of lines 12 to 14 taken, with code and
 * name. Undefined while one waits, a gap on a Form 540NR return.
 */
export function householdCreditsOnReturn(
  read: ReadField,
  info: SchedulePFilingInfo,
): Array<{ name: string; code: string; amount: number }> | Unsupported | undefined {
  if (!claimsHouseholdCredit(info)) return [];
  const used = usedOnReturn(read, info);
  const lines = [12, 13, 14] as const;
  const gap = lines.map((line) => used[line]).find(isGap);
  if (gap !== undefined) return gap;
  if (lines.some((line) => used[line] === undefined)) return undefined;
  return lines
    .filter((line) => typeof used[line] === "number")
    .map((line) => ({ ...SECTION_B1_CREDITS[line], amount: used[line] as number }));
}

/*
 * Form 540 line 46: line 15 column (b), "Enter the total amount of
 * nonrefundable renter's credit from column (b), Section B1 on Form 540, line
 * 46" (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01). Blank
 * with no credit; the gap with no record within the income limit.
 */
export function rentersCreditOnReturn(
  read: ReadField,
  info: SchedulePFilingInfo,
): number | Unsupported | undefined {
  const used = usedOnReturn(read, info)[15];
  return used === null ? undefined : used;
}
