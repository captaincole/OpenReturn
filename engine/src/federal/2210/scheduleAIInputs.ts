/*
 * Schedule AI's inputs: columns (a)–(c) from the stated periods, column (d)
 * from the return, and line 14 of each column (annualizedTax.ts) less a
 * section 1062 reduction.
 */

import { valueOrGap } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { standardDeduction } from "../1040/deductions.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { taxWithoutScheduleJ } from "../1040/taxOnIncome.js";
import { SECTION_1062_SHARE } from "../2210-f/lines.js";
import { filesScheduleJ, scheduleJTax } from "../schedule-j/form.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import { lineFourteenTaxes } from "./annualizedTax.js";
import { PERIOD_LAST_DAYS_2025 } from "./dates.js";
import type { Form2210Answers, Form2210FilingInfo } from "./filingInfo.js";
import { SELF_EMPLOYMENT_TAX, yearColumnAmounts, type ReturnAccessor } from "./returnAmounts.js";
import {
  ANNUALIZATION_AMOUNTS,
  taxableIncomeLines,
  type AnnualizedColumnInputs,
  type ScheduleAIInputs,
} from "./scheduleAI.js";
import { netEarningsFromProfit } from "./scheduleAIPartII.js";

type Form2210Info = Form2210FilingInfo &
  Form1040FilingInfo &
  Pick<ScheduleSEFilingInfo, "scheduleSEPeople">;
type Inputs = Omit<ScheduleAIInputs, "requiredAnnualPayment">;
type Amount = number | Unsupported | undefined;

/*
 * Column (d) line 16 takes what Form 1040 line 16 adds to the tax on taxable
 * income: the tax from Forms 8814 and 4972 that line-16::b01 names, and the
 * other line 16 taxes that Part I line 1 holds (Form 8621's section 1291 tax,
 * Form 8978, an education credit recapture; 6654(f)). Form 1040 line 16 less
 * its own tax on line 15.
 */
function line16Additions(form: ReturnAccessor, info: Form2210Info): Amount {
  const line16 = valueOrGap(form, "form-1040.line.16");
  if (isUnsupported(line16)) return line16;
  const line15 = numberOrBlank(form["form-1040.line.15"]);
  if (typeof line16 !== "number" || line15 === undefined) return undefined;
  const own = filesScheduleJ(info)
    ? scheduleJTax(form, info)
    : taxWithoutScheduleJ(form, info, line15);
  if (own === undefined || isUnsupported(own)) return own;
  return line16 - own;
}

/*
 * Line 28 by "a separate Schedule SE as a worksheet" when Schedule SE line 1b
 * takes out CRP payments (irs-2210-inst-2025::sec::line-28::b01).
 */
const netEarnings = (profit: number | undefined, conservationReserve: number | undefined) =>
  netEarningsFromProfit((profit ?? 0) - (conservationReserve ?? 0));

function periodColumns(
  answers: Form2210Answers,
  standard: number,
  bothSpouses: boolean,
): AnnualizedColumnInputs[] {
  return (answers.annualizedPeriods ?? []).map((period) => ({
    adjustedGrossIncome: period.adjustedGrossIncome,
    itemizedDeductions: period.itemizedDeductions ?? 0,
    standardDeduction: standard,
    qbiDeduction: period.qbiDeduction ?? 0,
    qualifiedDividends: period.qualifiedDividends ?? 0,
    netCapitalGain: period.netCapitalGain ?? 0,
    otherTaxes: period.otherTaxes ?? 0,
    credits: period.credits ?? 0,
    selfEmployment: {
      netEarnings: netEarnings(period.selfEmploymentProfit, period.conservationReservePayments),
      socialSecurityWages: period.socialSecurityWages ?? 0,
    },
    spouseSelfEmployment: bothSpouses
      ? {
          netEarnings: netEarnings(
            period.spouseSelfEmploymentProfit,
            period.spouseConservationReservePayments,
          ),
          socialSecurityWages: period.spouseSocialSecurityWages ?? 0,
        }
      : undefined,
  }));
}

/*
 * "reduce the tax for that period by an amount equal to 75 percent of the
 * applicable net tax liability ... Do not make this reduction for periods in
 * which the income from the qualified sale or exchange is not included"
 * (irs-2210-inst-2025::sec::line-14::b02).
 */
function section1062Reductions(answers: Form2210Answers): number[] {
  const liability = answers.section1062NetTaxLiability ?? 0;
  const included = answers.section1062IncomeDay;
  if (liability <= 0 || included === undefined) return PERIOD_LAST_DAYS_2025.map(() => 0);
  const reduction = roundDollars(SECTION_1062_SHARE * liability);
  return PERIOD_LAST_DAYS_2025.map((last) => (included <= last ? reduction : 0));
}

/* Line 14 of each column into its inputs, or the first gap, or "waiting". */
function withLineFourteen(
  form: ReturnAccessor,
  info: Form2210Info,
  answers: Form2210Answers,
  inputs: Inputs,
): Inputs | Unsupported | "waiting" {
  const taxable = inputs.columns.map(
    (column, index) => taxableIncomeLines(column, index, inputs.itemizes).line13,
  );
  const periods = answers.annualizedPeriods ?? [];
  const taxes = lineFourteenTaxes(form, info, periods, taxable, ANNUALIZATION_AMOUNTS);
  if (taxes === undefined) return "waiting";
  if (isUnsupported(taxes)) return taxes;
  const reductions = section1062Reductions(answers);
  const columns = inputs.columns.map((column, index) => ({
    ...column,
    line14: atLeast(0, taxes[index] - reductions[index]),
  }));
  return { ...inputs, columns };
}

/*
 * Columns (a)–(c) from the stated periods and (d) from the return. `line2` is
 * Part I line 2; `refundableCredits` is Part I line 3 without the section 1062
 * part, which line 14 takes instead.
 */
export function scheduleAIInputs(
  form: ReturnAccessor,
  info: Form2210Info,
  answers: Form2210Answers,
  partI: { line2: number; refundableCredits: number },
): Inputs | Unsupported | "waiting" {
  const year = yearColumnAmounts(form, info);
  const additions = line16Additions(form, info);
  if (isUnsupported(additions)) return additions;
  const itemizes = info.useItemizedDeductions === true;
  const standard = itemizes ? standardDeduction(info) : form["form-1040.line.12e"];
  if (!year || additions === undefined || typeof standard !== "number" || !info.filingStatus) {
    return "waiting";
  }
  const yearColumn: AnnualizedColumnInputs = {
    ...year,
    standardDeduction: standard,
    /* Line 16 (line-16::b01): Part I line 2 except SE tax, plus AMT and the line 16 additions. */
    otherTaxes:
      partI.line2 - sum(form[SELF_EMPLOYMENT_TAX]) + year.alternativeMinimumTax + additions,
    /* Line 18 (line-18::b01): the credits of Part I lines 1 and 3. */
    credits: year.nonrefundableCredits + partI.refundableCredits,
    selfEmployment: {
      netEarnings: year.selfEmploymentNetEarnings,
      socialSecurityWages: year.socialSecurityWages,
    },
  };
  const bothSpouses = year.spouseSelfEmployment !== undefined;
  const columns = [...periodColumns(answers, standard, bothSpouses), yearColumn];
  return withLineFourteen(form, info, answers, {
    columns,
    itemizes,
    filingStatus: info.filingStatus,
  });
}
