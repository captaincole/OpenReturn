/*
 * Parts II, III and IV of Form 8689, from the answers and the return's own
 * lines. Every function reads other forms' fields by their full id. A line of
 * the return that is blank counts as none; a gap there leaves Form 1040's AGI
 * or total tax blank too, so Part III waits with it.
 */

import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import { worksheetLine10 } from "../schedule-1/iraDeduction.js";
import { returnLine3, withLaterCopies } from "../schedule-se/copies.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { Form8689FilingInfo } from "./filingInfo.js";
import {
  deductionShare,
  line29,
  line30,
  line33,
  line35Thousandths,
  line36,
  partIVLines,
  type Form8689PartIV,
} from "./lines.js";

export type Accessor = { readonly [fieldId: string]: unknown };
export type Info = Form8689FilingInfo & ScheduleSEFilingInfo & Schedule1FilingInfo;
export type Line = number | Unsupported | undefined;

const NO_SELF_EMPLOYMENT_RULE =
  "The USVI self-employment income is above 0 and the return's (Schedule SE line 3) is 0 or less: lines 21 to 23 divide by it (irs-8689-form-2025::sec::lines-21-through-23::b01), and the instructions give no rule for that case.";
const NO_COMPENSATION_RULE =
  "The USVI compensation is above 0 and the return's (the IRA Deduction Worksheet's lines 8 and 9) is 0 or less: line 25 divides by it (irs-8689-form-2025::sec::line-25::b01), and the instructions give no rule for that case.";
const NO_AGI_RULE =
  "The USVI adjusted gross income (line 30) is above 0 and the return's (line 34) is 0 or less: line 35 divides by it (irs-8689-form-2025::sec::face-part-iii::b01), and the instructions give no rule for that case.";

const shareLine = (share: number | undefined | "no rule", reason: string): Line =>
  share === "no rule" ? unsupported(reason) : share;

const isGap = (line: Line): line is Unsupported => typeof line === "object";

/*
 * The return's compensation for line 25 and the Archer MSA part of line 29:
 * the IRA Deduction Worksheet's line 10 (wages, alimony, and net earnings from
 * self-employment less Schedule 1 lines 15 and 16), as Schedule 1 line 20 figures it.
 */
function worldwideCompensation(form: Accessor, info: Info): number {
  const wagesAndAlimony = sum(info.iraWages, form["schedule-1.0.line.2a"]);
  const earnings =
    sum(withLaterCopies(form["schedule-se.0.line.6"], info, "0.line.6")) -
    sum(form["schedule-1.1.line.15"], form["schedule-1.1.line.16"]);
  return worksheetLine10(wagesAndAlimony, earnings);
}

/* Lines 21 to 23: Schedule 1 lines 15, 16 and 17, each shared by self-employment income. */
export function selfEmploymentShare(form: Accessor, info: Info, scheduleOneLine: string): Line {
  const share = deductionShare(
    numberOrBlank(form[`schedule-1.1.line.${scheduleOneLine}`]),
    info.form8689Answers?.selfEmploymentIncome,
    returnLine3(info),
  );
  return shareLine(share, NO_SELF_EMPLOYMENT_RULE);
}

/* Line 25 (Schedule 1 line 20) and the Archer MSA part of line 29 (line 23), shared by compensation. */
export function compensationShare(form: Accessor, info: Info, scheduleOneLine: string): Line {
  const deduction = numberOrBlank(form[`schedule-1.1.line.${scheduleOneLine}`]);
  if (deduction === undefined) return undefined;
  const share = deductionShare(
    deduction,
    info.form8689Answers?.compensation,
    worldwideCompensation(form, info),
  );
  return shareLine(share, NO_COMPENSATION_RULE);
}

/* The stated Part II lines 17 to 20, 24 and 26: the part of each deduction that belongs to the USVI income. */
export function statedLines(info: Info) {
  const answers = info.form8689Answers;
  return {
    line17: roundDollars(answers?.educatorExpenses),
    line18: roundDollars(answers?.reservistArtistOfficialExpenses),
    line19: roundDollars(answers?.hsaDeduction),
    line20: roundDollars(answers?.armedForcesMoving),
    line24: roundDollars(answers?.earlyWithdrawalPenalty),
    line26: roundDollars(answers?.studentLoanInterest),
  };
}

/* Line 29, or the first gap among the lines it adds. */
export function line29Of(form: Accessor, info: Info): Line {
  const shared = [
    selfEmploymentShare(form, info, "15"),
    selfEmploymentShare(form, info, "16"),
    selfEmploymentShare(form, info, "17"),
    compensationShare(form, info, "20"),
  ];
  const archerMsa = compensationShare(form, info, "23");
  const gap = [...shared, archerMsa].find(isGap);
  if (gap !== undefined) return gap;
  const amounts = [...Object.values(statedLines(info)), ...shared] as Array<number | undefined>;
  return line29(amounts, archerMsa as number | undefined, info.form8689Answers?.otherAdjustments);
}

/* Line 30: line 16 less line 29. */
export function line30Of(form: Accessor, info: Info): Line {
  const partI = info.form8689PartI;
  if (partI === undefined) return undefined;
  const total29 = line29Of(form, info);
  if (isGap(total29)) return total29;
  return line30(partI.line16, total29);
}

/*
 * Line 32: "Enter the total of the amounts from the following"
 * (irs-8689-form-2025::sec::line-32::b01). Form 1040: the earned income
 * credit, the additional child tax credit, the American opportunity credit.
 * Schedule 2: self-employment tax, the taxes on unreported tips and
 * uncollected wages, household employment taxes, uncollected tax on tips or
 * group-term life insurance, golden parachute payments, the excise tax on
 * insider stock compensation. Form 5329: the additional taxes on excess
 * contributions (Parts III to VIII) and on excess accumulation (Part IX), not
 * the early distribution taxes of Parts I and II. Schedule 3: the section 1341
 * credit and the deferred net 965 tax liability.
 */
const LINE_32_FIELDS = [
  "form-1040.line.27a",
  "form-1040.line.28",
  "form-1040.line.29",
  "schedule-2.0.line.4_self_employment_tax",
  "schedule-2.0.line.5_ss_medicare_tax_unreported_tips",
  "schedule-2.0.line.6_uncollected_ss_medicare_tax_wages",
  "schedule-2.0.line.9_household_employment_taxes",
  "schedule-2.0.line.13_uncollected_ss_medicare_rrta_tax_w2",
  "schedule-2.1.line.17k_golden_parachute_payments",
  "schedule-2.1.line.17m_excise_tax_insider_stock_compensation_expatriated_corp",
  "form-5329.0.line.17_additional_tax_traditional_ira",
  "form-5329.0.line.25_additional_tax_roth_ira",
  "form-5329.1.line.33_coverdell_additional_tax",
  "form-5329.1.line.41_archer_msa_additional_tax",
  "form-5329.1.line.49_hsa_additional_tax",
  "form-5329.1.line.51_able_additional_tax",
  "form-5329.2.line.55_excess_accumulation_additional_tax",
  "schedule-3.0.line.13b",
  "schedule-3.0.line.13d",
];

/*
 * The third Schedule 3 item, "Credit under section 960(c) with respect to an
 * excess limitation account", is on Schedule 3 line 13z with this form's own
 * credit: line 32 cannot read 13z, and the engine has no fact for it (QUESTIONS.md).
 */
export const line32Of = (form: Accessor): number | undefined =>
  sumOrBlank(...LINE_32_FIELDS.map((id) => numberOrBlank(form[id])));

/* Line 33: line 31 (Form 1040 line 24) less line 32; blank while line 31 is. */
export function line33Of(form: Accessor): number | undefined {
  const total31 = numberOrBlank(form["form-1040.line.24"]);
  return total31 === undefined ? undefined : line33(total31, sum(line32Of(form)));
}

/* Line 35 in thousandths; blank while line 30 or line 34 (Form 1040 line 11a) is blank. */
export function line35Of(form: Accessor, info: Info): Line {
  const usviAgi = line30Of(form, info);
  if (usviAgi === undefined || isGap(usviAgi)) return usviAgi;
  const worldwideAgi = numberOrBlank(form["form-1040.line.11a"]);
  if (worldwideAgi === undefined) return undefined;
  const ratio = line35Thousandths(usviAgi, worldwideAgi);
  return ratio === "no rule" ? unsupported(NO_AGI_RULE) : ratio;
}

/* Line 36: the tax allocated to the USVI. */
export function line36Of(form: Accessor, info: Info): Line {
  const ratio = line35Of(form, info);
  if (ratio === undefined || isGap(ratio)) return ratio;
  const taxBase = line33Of(form);
  return taxBase === undefined ? undefined : line36(taxBase, ratio);
}

/* Part IV, or the gap of line 36; undefined while line 36 is blank. */
export function partIVOf(form: Accessor, info: Info): Form8689PartIV | Unsupported | undefined {
  const answers = info.form8689Answers;
  const allocated = line36Of(form, info);
  if (typeof allocated !== "number") return allocated;
  return answers === undefined ? undefined : partIVLines(answers, allocated);
}
