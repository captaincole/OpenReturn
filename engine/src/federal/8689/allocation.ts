/*
 * Parts II, III and IV of Form 8689, from the answers and the return's own
 * lines. Every function reads other forms' fields by their full id. A line of
 * the return that is blank counts as none once final; upstream gaps propagate
 * via withGapsOnRead, and waiting line 32 sources hold lines 32 and 33.
 */

import { isUnsupported } from "../../lineAmount.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { files2555 } from "../2555/results.js";
import type { Form4563FilingInfo } from "../4563/filingInfo.js";
import { form4563Waits } from "../4563/results.js";
import type { Form5329FilingInfo } from "../5329/filingInfo.js";
import { form5329PartsIIIThroughIXTax } from "../5329/taxTotals.js";
import { partIOf } from "../8863/credit.js";
import type { Form8863FilingInfo } from "../8863/filingInfo.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import { worksheetLine10 } from "../schedule-1/iraDeduction.js";
import type { Schedule3PartTwoInfo } from "../schedule-3/filingInfo.js";
import { schedule8812Line18aGap } from "../schedule-8812/earnedIncomeGap.js";
import type { Schedule8812FilingInfo } from "../schedule-8812/filingInfo.js";
import { puertoRicoWaits } from "../schedule-8812/puertoRico.js";
import { eicOutcome, type EicOutcomeInfo } from "../schedule-eic/outcome.js";
import { householdEmploymentTaxesWait } from "../schedule-h/results.js";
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
export type Info = Form8689FilingInfo &
  ScheduleSEFilingInfo &
  Schedule1FilingInfo &
  Form4563FilingInfo &
  Form5329FilingInfo &
  Form8863FilingInfo &
  EicOutcomeInfo &
  Pick<Form1040FilingInfo, "form1040Answers"> &
  Pick<
    Schedule8812FilingInfo,
    "dependents" | "childTaxCreditCount" | "puertoRicoResidence" | "schedule8812EarnedIncome"
  > &
  Pick<Schedule3PartTwoInfo, "schedule3ClaimOfRightWaits" | "schedule3DeferredSection965Waits">;
export type Line = number | Unsupported | undefined;

const NO_SELF_EMPLOYMENT_RULE =
  "The USVI self-employment income is above 0 and the return's (Schedule SE line 3) is 0 or less: lines 21 to 23 divide by it (irs-8689-form-2025::sec::lines-21-through-23::b01), and the instructions give no rule for that case.";
const NO_COMPENSATION_RULE =
  "The USVI compensation is above 0 and the return's (the IRA Deduction Worksheet's lines 8 and 9) is 0 or less: line 25 divides by it (irs-8689-form-2025::sec::line-25::b01), and the instructions give no rule for that case.";
const NO_AGI_RULE =
  "The USVI adjusted gross income (line 30) is above 0 and the return's (line 34) is 0 or less: line 35 divides by it (irs-8689-form-2025::sec::face-part-iii::b01), and the instructions give no rule for that case.";
const JOINT_IRA_GAP =
  "On a joint return with an IRA deduction, Form 8689 line 25 apportions each spouse's deduction by that spouse's own USVI and worldwide compensation (irs-8689-form-2025::sec::line-25::b01), and no fact splits the USVI compensation by spouse.";
const JOINT_ARCHER_MSA_GAP =
  "On a joint return with an Archer MSA deduction, Form 8689 line 29 apportions each spouse's deduction by that spouse's own USVI and worldwide compensation (irs-8689-form-2025::sec::line-29::b01, ::line-25::b01), and the engine does not split compensation or Schedule 1 lines 2a, 15 and 16 by spouse.";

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
  if (deduction === 0) return 0;
  if (info.filingStatus === "married_filing_jointly" && deduction > 0) {
    return unsupported(scheduleOneLine === "23" ? JOINT_ARCHER_MSA_GAP : JOINT_IRA_GAP);
  }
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
 * contributions (Parts III to VIII) and on excess accumulation (Part IX) of
 * every person's form (form5329PartsIIIThroughIXTax), not the early
 * distribution taxes of Parts I and II. Schedule 3: the section 1341 credit
 * and the deferred net 965 tax liability.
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
  "schedule-3.0.line.13b",
  "schedule-3.0.line.13d",
];

function eicWaits(form: Accessor, info: Info): boolean {
  const eic = eicOutcome(form, info);
  if (eic.kind === "waiting") return true;
  return eic.kind === "credit" && numberOrBlank(form["form-1040.line.27a"]) === undefined;
}

function actcWaits(form: Accessor, info: Info): boolean {
  if (numberOrBlank(form["form-1040.line.28"]) !== undefined) return false;
  if (info.form1040Answers?.declineAdditionalChildTaxCredit === true) return false;
  if (files2555(info)) return false;
  if (schedule8812Line18aGap(form, info) !== undefined) return false;
  const line12 = numberOrBlank(form["schedule-8812.0.line.12_credit_after_phaseout"]);
  const line14 = numberOrBlank(
    form["schedule-8812.0.line.14_child_tax_credit_and_other_dependents"],
  );
  const line16b = numberOrBlank(form["schedule-8812.1.line.16b_qualifying_children_times_1700"]);
  if (line12 === undefined) {
    return (
      info.dependents?.some((row) => row.credit === undefined) === true ||
      (info.mustFile?.["schedule-8812"]?.value === true &&
        info.childTaxCreditCount !== 0 &&
        (numberOrBlank(form["form-1040.line.11b"]) === undefined ||
          form4563Waits(info) ||
          puertoRicoWaits(info)))
    );
  }
  if (line14 === undefined) return true;
  return line12 > line14 && line16b !== 0;
}

function aotcWaits(form: Accessor, info: Info): boolean {
  if (info.mustFile?.["form-8863"]?.value !== true) return false;
  const figured = info.form8863;
  if (figured === undefined || figured.totalsWait || info.filingStatus === undefined) return true;
  if (!figured.americanOpportunity) return false;
  const partI = partIOf(form, info);
  if (partI === undefined) return true;
  if (isUnsupported(partI)) return false;
  if (!partI.credit) return false;
  if (partI.line9 === undefined) return true;
  return partI.line8 !== undefined && numberOrBlank(form["form-1040.line.29"]) === undefined;
}

/*
 * True while any line 32 source is still waiting for an answer. Checked
 * directly rather than through refundableCreditsFinal/line31Waits, which read
 * Schedule 3 line 13z and would cycle back to Form 8689 line 41.
 */
function line32Waits(form: Accessor, info: Info): boolean {
  return (
    eicWaits(form, info) ||
    actcWaits(form, info) ||
    aotcWaits(form, info) ||
    info.schedule3ClaimOfRightWaits === true ||
    info.schedule3DeferredSection965Waits === true ||
    householdEmploymentTaxesWait(form)
  );
}

type Line32State = number | Unsupported | "waits" | "blank";

function line32State(form: Accessor, info: Info): Line32State {
  // Read every LINE_32_FIELDS id first so withGapsOnRead sees any upstream gap on the line.
  const fieldValues = LINE_32_FIELDS.map((id) => numberOrBlank(form[id]));
  const form5329 = form5329PartsIIIThroughIXTax(form, info);
  if (isUnsupported(form5329)) return form5329;
  if (form5329 === undefined || line32Waits(form, info)) return "waits";
  const total = sumOrBlank(...fieldValues, form5329 === "none" ? undefined : form5329);
  return total === undefined ? "blank" : total;
}

/*
 * The third Schedule 3 item, "Credit under section 960(c) with respect to an
 * excess limitation account", is on Schedule 3 line 13z with this form's own
 * credit: line 32 cannot read 13z, and the engine has no fact for it (QUESTIONS.md).
 */
export function line32Of(form: Accessor, info: Info): Line {
  const state = line32State(form, info);
  return state === "waits" || state === "blank" ? undefined : state;
}

/* Line 33: line 31 (Form 1040 line 24) less line 32; blank while line 31 or line 32 waits. */
export function line33Of(form: Accessor, info: Info): Line {
  const total31 = numberOrBlank(form["form-1040.line.24"]);
  const state = line32State(form, info);
  if (isUnsupported(state)) return state;
  if (total31 === undefined || state === "waits") return undefined;
  return line33(total31, state === "blank" ? 0 : state);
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
  const taxBase = line33Of(form, info);
  if (taxBase === undefined || isGap(taxBase)) return taxBase;
  return line36(taxBase, ratio);
}

/* Part IV, or the gap of line 36; undefined while line 36 is blank. */
export function partIVOf(form: Accessor, info: Info): Form8689PartIV | Unsupported | undefined {
  const answers = info.form8689Answers;
  const allocated = line36Of(form, info);
  if (typeof allocated !== "number") return allocated;
  return answers === undefined ? undefined : partIVLines(answers, allocated);
}
