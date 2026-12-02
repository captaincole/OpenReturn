/*
 * Schedule 1 line 1: taxable refunds of state and local income taxes. The
 * refund is Form 1099-G box 2; the State and Local Income Tax Refund Worksheet
 * (irs-1040-inst-2025::sec::line-7::b03 to b05) figures the taxable part from
 * the 2024 return, which the taxpayer states (facts/kinds/stateRefund.ts).
 */

import { getGovernmentPaymentsFacts, STATE_REFUND_KEYS } from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { missingInputs, num, text, type ResolverInputs } from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";

/* Worksheet line 5: the 2024 standard deduction by the 2024 filing status (::line-7::b04). */
export const STANDARD_DEDUCTION_2024: Record<FilingStatus, number> = {
  single: 14_600,
  married_filing_separately: 14_600,
  married_filing_jointly: 29_200,
  qualifying_surviving_spouse: 29_200,
  head_of_household: 21_900,
};
/* Worksheet line 6: "Multiply the number of boxes checked by $1,550 ($1,950 if your 2024 filing status was single or head of household)". */
export const PER_BOX_2024 = 1_550;
export const PER_BOX_UNMARRIED_2024 = 1_950;
/* Exception 1: "You received a refund in 2025 that is for a tax year other than 2024" (::exception-see-itemized-deduction-re::b02). */
const WORKSHEET_TAX_YEAR = "2024";

export const BUSINESS_REFUND_GAP =
  "A Form 1099-G box 2 refund marked as trade or business income (box 8) is reported on Schedule C or F, and the engine does not route it there.";
export const OTHER_YEAR_REFUND_GAP =
  "A Form 1099-G box 2 refund for a tax year other than 2024 (box 3): Pub. 525, Itemized Deduction Recoveries, figures the taxable part, and the engine does not model it.";
export const PUB_525_GAP =
  "A case of the Exception for line 1 applies: Pub. 525, Itemized Deduction Recoveries, figures the taxable part of the refund, and the engine does not model it.";

/* The answers the worksheet reads, all from the 2024 return. */
export interface RefundWorksheetInput {
  /* Line 1: the income tax refund (Form 1099-G box 2, cents kept). */
  refund: number;
  line5d: number;
  line5e: number;
  line17: number;
  filingStatus: FilingStatus;
  boxesChecked: number;
  /* A 2024 separate return whose spouse itemized: skip lines 5 through 7. */
  spouseItemized: boolean;
}

/* Each worksheet line; a STOP leaves the later lines out and line 9 at 0. */
export interface RefundWorksheet {
  line1: number;
  line2?: number;
  line3: number;
  line4?: number;
  line7?: number;
  line8?: number;
  /* The taxable part of the refund, Schedule 1 line 1; 0 when "None of your refund is taxable". */
  line9: number;
}

/* Lines 4 to 8: the itemized deductions above the 2024 standard deduction. */
function line8Of(input: RefundWorksheetInput): { line4: number; line7?: number; line8: number } {
  const line4 = input.line17;
  // "If the filing status on your 2024 Form 1040 ... was married filing separately and your spouse itemized ... enter the amount from line 4 on line 8."
  if (input.filingStatus === "married_filing_separately" && input.spouseItemized) {
    return { line4, line8: line4 };
  }
  const unmarried = input.filingStatus === "single" || input.filingStatus === "head_of_household";
  const line6 = input.boxesChecked * (unmarried ? PER_BOX_UNMARRIED_2024 : PER_BOX_2024);
  const line7 = STANDARD_DEDUCTION_2024[input.filingStatus] + line6;
  // Line 8: "Is the amount on line 7 less than the amount on line 4? No. STOP" (::line-7::b05).
  return { line4, line7, line8: atLeast(0, line4 - line7) };
}

/* The State and Local Income Tax Refund Worksheet (::line-7::b03 to b05), cents kept. */
export function refundWorksheet(input: RefundWorksheetInput): RefundWorksheet {
  const line1 = Math.min(input.refund, input.line5d);
  // Line 2: "Is the amount of ... taxes paid in 2024 ... more than the amount on your 2024 Schedule A, line 5e?"
  const line2 = input.line5d > input.line5e ? input.line5d - input.line5e : undefined;
  // "No. Enter the amount from line 1 on line 3"; line 3: "Is the amount on line 1 more than the amount on line 2? No. STOP".
  const line3 = line2 === undefined ? line1 : atLeast(0, line1 - line2);
  if (line3 === 0) return { line1, line2, line3, line9: 0 };
  const { line4, line7, line8 } = line8Of(input);
  // Line 9: "Enter the smaller of line 3 or line 8".
  return { line1, line2, line3, line4, line7, line8, line9: Math.min(line3, line8) };
}

/*
 * Line 1 as the resolver finds it: the taxable part (cents kept), the gap, or
 * the answers it waits for. No refund in box 2: nothing.
 */
export interface StateRefundLine {
  refund?: number;
  taxable?: number;
  gap?: string;
  missing: string[];
}

const isFilingStatus = (value: string | undefined): value is FilingStatus =>
  value !== undefined && Object.hasOwn(STANDARD_DEDUCTION_2024, value);

/* The worksheet's answers about the 2024 return, or the keys still missing. */
function worksheetAnswers(inputs: ResolverInputs, refund: number) {
  const status = text(inputs, STATE_REFUND_KEYS.filingStatus2024);
  const separate = status === "married_filing_separately";
  const spouseItemized = inputs.factByKey.get(STATE_REFUND_KEYS.spouseItemized2024);
  const answers = {
    [STATE_REFUND_KEYS.scheduleALine5d2024]: num(inputs, STATE_REFUND_KEYS.scheduleALine5d2024),
    [STATE_REFUND_KEYS.scheduleALine5e2024]: num(inputs, STATE_REFUND_KEYS.scheduleALine5e2024),
    [STATE_REFUND_KEYS.scheduleALine17_2024]: num(inputs, STATE_REFUND_KEYS.scheduleALine17_2024),
    [STATE_REFUND_KEYS.filingStatus2024]: isFilingStatus(status) ? status : undefined,
    [STATE_REFUND_KEYS.boxesChecked2024]: num(inputs, STATE_REFUND_KEYS.boxesChecked2024),
    ...(separate
      ? {
          [STATE_REFUND_KEYS.spouseItemized2024]:
            typeof spouseItemized === "boolean" ? spouseItemized : undefined,
        }
      : {}),
  };
  const missing = missingInputs(answers);
  if (missing.length > 0 || !isFilingStatus(status)) return { missing };
  const input: RefundWorksheetInput = {
    refund,
    line5d: answers[STATE_REFUND_KEYS.scheduleALine5d2024] as number,
    line5e: answers[STATE_REFUND_KEYS.scheduleALine5e2024] as number,
    line17: answers[STATE_REFUND_KEYS.scheduleALine17_2024] as number,
    filingStatus: status,
    boxesChecked: answers[STATE_REFUND_KEYS.boxesChecked2024] as number,
    spouseItemized: spouseItemized === true,
  };
  return { missing, input };
}

/* Line 1 from every Form 1099-G box 2 and the 2024 answers. */
export function stateRefundLine(inputs: ResolverInputs): StateRefundLine {
  const forms = getGovernmentPaymentsFacts(inputs.facts).filter((form) => (form.box2 ?? 0) > 0);
  if (forms.length === 0) return { missing: [] };
  const refund = sum(...forms.map((form) => form.box2));
  if (forms.some((form) => form.box8 === true))
    return { refund, gap: BUSINESS_REFUND_GAP, missing: [] };
  const otherYear = forms.some(
    (form) => form.box3 !== undefined && form.box3 !== WORKSHEET_TAX_YEAR,
  );
  if (otherYear) return { refund, gap: OTHER_YEAR_REFUND_GAP, missing: [] };
  // "None of your refund is taxable if, in the year you paid the tax, you either (a) didn't itemize ... or (b) elected to deduct ... sales taxes" (::additional-income::b01).
  const deducted = inputs.factByKey.get(STATE_REFUND_KEYS.deductedIncomeTaxes2024);
  if (typeof deducted !== "boolean") {
    return { refund, missing: [STATE_REFUND_KEYS.deductedIncomeTaxes2024] };
  }
  if (!deducted) return { refund, taxable: 0, missing: [] };
  const pub525 = inputs.factByKey.get(STATE_REFUND_KEYS.pub525Case);
  if (typeof pub525 !== "boolean") return { refund, missing: [STATE_REFUND_KEYS.pub525Case] };
  if (pub525) return { refund, gap: PUB_525_GAP, missing: [] };
  const { missing, input } = worksheetAnswers(inputs, refund);
  if (input === undefined) return { refund, missing };
  return { refund, taxable: refundWorksheet(input).line9, missing: [] };
}
