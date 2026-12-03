/*
 * Schedule P (540NR) Part III, Section B1, lines 12 to 15: the credits that
 * reduce net tax and have no carryover. Schedule P (540) figures these lines
 * from the Form 540 worksheets and gives a gap on Form 540NR
 * (schedule-p/sectionB1.ts); this schedule takes the Form 540NR worksheets:
 * "Enter the lesser of the prorated credit or the maximum allowed for the
 * credit from the worksheet for line 55 in the instructions of the Form
 * 540NR" (ca-540nr-sched-p-inst-2025::sec::section-b1-instructions::b01).
 * Lines 12 to 14 print the credit from the Form 540NR worksheet, the credit
 * percentage and, in column (a), the prorated credit
 * (ca-540nr-sched-p-face-2025::sec::face-part-iii::b02). Line 15 is the
 * renter's credit by months (sectionB1Lines.ts). Columns (b) and (c) run from
 * line 11 column (c), in the form's line order (Schedule P (540)'s
 * sectionB1Rows, decision schedule-p-1).
 */

import type { FormAccessor } from "../../../defineForm.js";
import { CA_RESIDENCY } from "../../../facts/index.js";
import { numberOrBlank, sum } from "../../../money.js";
import type { Unsupported } from "../../../types.js";
import type { FilingStatus } from "../../../values.js";
import { caExemptionCreditsAfterLimit } from "../../../worksheets/caAgiLimitation.js";
import type { CreditRow } from "../3804-cr/lines.js";
import { nonresidentRentersCredit, ratioDigits } from "../540nr/lines.js";
import { isGap } from "../schedule-p/gaps.js";
import {
  claimsDependentParent,
  claimsJointCustody,
  sectionB1Rows,
  type SectionB1Line,
} from "../schedule-p/sectionB1.js";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import type { Bind } from "./fromScheduleP.js";
import {
  HOUSEHOLD_CREDIT_CAP,
  householdCreditPercentage,
  jointCustodyCredit540NR,
  proratedHouseholdCredit,
  SENIOR_HOUSEHOLD_CREDIT_CAP,
  seniorHouseholdCredit540NR,
} from "./sectionB1Lines.js";
import type { ScheduleP540NR } from "./types.js";

type Form = FormAccessor<ScheduleP540NR>;
type Info = ScheduleP540NRFilingInfo;
/* A credit: a number, null with no credit taken, a gap, or undefined while it waits. */
type LineCredit = number | null | Unsupported | undefined;

/* A Form 540NR line, read across forms. */
const NR = (line: string) => `form-540nr.${line}`;

const statusOf = (info: Info): FilingStatus | undefined =>
  info.californiaFilingStatus ?? info.filingStatus;

/*
 * Lines 12 and 13 run Schedule P (540)'s filing status tests
 * (schedule-p/sectionB1.ts), the same texts as Form 540NR lines 51 and 52:
 * line 12 not for head of household, joint or surviving spouse; line 13 only
 * for married/RDP filing separately, and "you are only allowed to claim one or
 * the other, not both" (ca-540nr-booklet-2025::sec::line-52-credit-for-dependent-parent-code-173::b01).
 */

/*
 * Worksheet line 1's line 11, or line n of the AGI Limitation Worksheet when
 * federal AGI is over the limit (::line-51-credit-for-joint-custody-head-of-household::b01):
 * the worksheet on Form 540NR lines 7 to 10 and 13 (540nr/tax.ts, line 39).
 */
function exemptionCreditsAfterLimit(form: Form, info: Info): number {
  const read = (line: string) => sum(form[NR(line)]);
  const status = statusOf(info);
  const agi = numberOrBlank(form[NR("1.line.13_federal_agi")]);
  if (status === undefined || agi === undefined) return read("1.line.11_total_exemption_amount");
  return caExemptionCreditsAfterLimit({
    filingStatus: status,
    federalAgi: agi,
    personalCount: sum(
      form[NR("0.line.7_personal_exemption_count")],
      form[NR("0.line.8_blind_exemption_count")],
      form[NR("0.line.9_senior_exemption_count")],
    ),
    personalAmount: sum(
      form[NR("0.line.7_personal_exemption_amount")],
      form[NR("0.line.8_blind_exemption_amount")],
      form[NR("0.line.9_senior_exemption_amount")],
    ),
    dependentCount: read("0.line.10_dependent_exemption_count"),
    dependentAmount: read("0.line.10_dependent_exemption_amount"),
  });
}

const positiveOrNull = (amount: number): number | null => (amount > 0 ? amount : null);

/* Lines 12 and 13: the Form 540NR worksheet for line 51 (sectionB1Lines.ts). */
function custodyWorksheet(form: Form, info: Info, claimed: boolean): LineCredit {
  if (!claimed) return null;
  const line31 = numberOrBlank(form[NR("1.line.31_tax_amount")]);
  if (line31 === undefined) return undefined;
  const line41 = numberOrBlank(form[NR("1.line.41_tax_amount")]) ?? 0;
  return positiveOrNull(
    jointCustodyCredit540NR(line31, exemptionCreditsAfterLimit(form, info), line41),
  );
}

/* Line 14: the Form 540NR worksheet for line 53, with AGI from all sources (line 17). */
function seniorWorksheet(form: Form, info: Info): LineCredit {
  if (info.caHouseholdCredits?.seniorHeadOfHousehold !== true) return null;
  const line19 = numberOrBlank(form[NR("1.line.19_total_taxable_income")]);
  const agi = numberOrBlank(form[NR("1.line.17_agi_all_sources")]);
  if (line19 === undefined || agi === undefined) return undefined;
  return positiveOrNull(seniorHouseholdCredit540NR(line19, agi));
}

/* The credit from Form 540NR of lines 12 to 14, before the percentage. */
export function creditFrom540NR(form: Form, info: Info, line: 12 | 13 | 14): LineCredit {
  if (line === 12) return custodyWorksheet(form, info, claimsJointCustody(info));
  if (line === 13) return custodyWorksheet(form, info, claimsDependentParent(info));
  return seniorWorksheet(form, info);
}

/* The credit percentage: Form 540NR line 38, at most 1.0000 (sectionB1Lines.ts). */
export function creditPercentage(form: Form): number | undefined {
  const line35 = numberOrBlank(form[NR("1.line.35_ca_taxable_income")]);
  const line19 = numberOrBlank(form[NR("1.line.19_total_taxable_income")]);
  if (line35 === undefined || line19 === undefined) return undefined;
  return householdCreditPercentage(line35, line19);
}

const CAP: Record<12 | 13 | 14, number> = {
  12: HOUSEHOLD_CREDIT_CAP,
  13: HOUSEHOLD_CREDIT_CAP,
  14: SENIOR_HOUSEHOLD_CREDIT_CAP,
};

/* Column (a) of lines 12 to 14: the prorated credit. */
function proratedCredit(form: Form, info: Info, line: 12 | 13 | 14): LineCredit {
  const credit = creditFrom540NR(form, info, line);
  if (credit === null || credit === undefined || isGap(credit)) return credit;
  const percentage = creditPercentage(form);
  if (percentage === undefined) return undefined;
  return positiveOrNull(proratedHouseholdCredit(credit, percentage, CAP[line]));
}

/*
 * Line 15: the Form 540NR record, by Form 540NR line 61's rule
 * (540nr/lines.ts, nonresidentRentersCredit): question 1, "Were you a
 * resident of California for at least six full months" (ca-540nr-booklet-2025::sec::franchise-tax-board::b04),
 * and question 11, the chart by "the number of full months you were a
 * resident of and rented property in California", both read the record's
 * months; question 2 reads Form 540NR line 17; questions 3 to 10 are Form
 * 540's. A nonresident was not a resident for six months: no credit. With no
 * record and AGI within the limit the line keeps Schedule P (540)'s reason. It
 * reads only Form 540NR lines, so Form 540NR line 61 asks it for that gap
 * (540nr/schedulePCredits.ts): a read of a gap field gives no value.
 *
 * DECISION (2026-12-02, by the author, schedule-p-540nr-1): the credit goes
 * by the months, not in full. Text A, the record: "Use the following chart to
 * find the amount of your credit based on the number of full months you were a
 * resident of and rented property in California in 2025"
 * (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01).
 * Text B, FTB Pub. 1100: the California percentage "does not apply to
 * renter's credit ... California allows these credits in full"
 * (ftb-pub-1100-2025::sec::credits::b01). The engine follows Text A: the
 * record is the credit's own instructions, and Pub. 1100 speaks of the line 38
 * percentage only (R&TC 17053.5(e), ca-rtc-2025::sec::s17053.5::e, says one
 * twelfth for each full month).
 */
export function rentersCredit540NR(
  form: { readonly [fieldId: string]: unknown },
  info: Info,
): LineCredit {
  if (info.caResidency === CA_RESIDENCY.nonresident) return null;
  const status = statusOf(info);
  const line17 = numberOrBlank(form[NR("1.line.17_agi_all_sources")]);
  if (status === undefined || line17 === undefined) return undefined;
  const record = info.caRentersCreditRecord;
  // No record stated: no credit and nothing asked, at any income (decision schedule-p-2).
  if (record === undefined) return null;
  const outcome = nonresidentRentersCredit({
    status,
    line17,
    claimable: info.caRentersClaimable === true,
    record,
  });
  if (outcome === "waiting") return undefined;
  return outcome === "none" || outcome <= 0 ? null : outcome;
}

/* Column (a) of each line. */
function sectionB1Credits(form: Form, info: Info): Record<SectionB1Line, LineCredit> {
  return {
    12: proratedCredit(form, info, 12),
    13: proratedCredit(form, info, 13),
    14: proratedCredit(form, info, 14),
    15: rentersCredit540NR(form, info),
  };
}

const LINES_BEFORE: Record<SectionB1Line, readonly SectionB1Line[]> = {
  12: [],
  13: [12],
  14: [12, 13],
  15: [12, 13, 14],
};

/*
 * Each line's row from line 11 column (c). A line that takes a credit reads
 * line 11 plainly, so a gap there leaves it blank behind the gap
 * (gapsOnRead.ts), and a gap on an earlier line that takes a credit is its gap:
 * the balance it starts from is not known (Schedule P (540)'s rule, law audit
 * schedule-p-F6). A line with no credit stays blank and reads nothing.
 */
const rowOf = (form: Form, info: Info, line: SectionB1Line) => {
  const credits = sectionB1Credits(form, info);
  if (credits[line] === null) return null;
  const opening = numberOrBlank(form["2.part3.11_tax_balance_col_c"]);
  const rows = sectionB1Rows(credits, opening);
  const gapBefore = LINES_BEFORE[line].map((each) => rows[each]).find(isGap);
  return gapBefore ?? rows[line];
};

const column =
  (line: SectionB1Line, pick: (row: CreditRow) => number): Bind =>
  (form, info) => {
    const row = rowOf(form, info, line);
    if (row === null || row === undefined) return undefined;
    return isGap(row) ? row : pick(row);
  };

/* The credit from Form 540NR and the percentage print only on a line that takes a credit. */
const fromForm540NR =
  (line: 12 | 13 | 14): Bind =>
  (form, info) => {
    const credit = creditFrom540NR(form, info, line);
    return credit === null ? undefined : credit;
  };

const percentageText =
  (line: 12 | 13 | 14): Bind =>
  (form, info) => {
    if (creditFrom540NR(form, info, line) === null) return undefined;
    const percentage = creditPercentage(form);
    if (percentage === undefined) return undefined;
    const { whole, decimals } = ratioDigits(percentage);
    return `${whole}.${decimals}`;
  };

const available = (row: CreditRow) => row.available;
const used = (row: CreditRow) => row.used;
const balance = (row: CreditRow) => row.balance;

const CREDIT_LINE_FIELDS = {
  12: "2.part3.12_joint_custody_hoh",
  13: "2.part3.13_dependent_parent",
  14: "2.part3.14_senior_hoh",
} as const;

function householdLineBindings(line: 12 | 13 | 14): Record<string, Bind> {
  const prefix = CREDIT_LINE_FIELDS[line];
  return {
    [`${prefix}_credit_from_540nr`]: fromForm540NR(line),
    [`${prefix}_credit_percentage`]: percentageText(line),
    [`${prefix}_credit_amount_col_a`]: column(line, available),
    [`${prefix}_credit_used_col_b`]: column(line, used),
    [`${prefix}_tax_balance_col_c`]: column(line, balance),
  };
}

export const SECTION_B1_BINDINGS: Readonly<Record<string, Bind>> = {
  ...householdLineBindings(12),
  ...householdLineBindings(13),
  ...householdLineBindings(14),
  "2.part3.15_renters_credit_amount_col_a": column(15, available),
  "2.part3.15_renters_credit_used_col_b": column(15, used),
  "2.part3.15_renters_tax_balance_col_c": column(15, balance),
};
