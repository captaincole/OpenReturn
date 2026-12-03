/*
 * Schedule AI line 14, the tax on line 13 of each column. "To compute the tax,
 * see the instructions for your tax return ... Form 1040 or 1040-SR filers can
 * use the Tax Table; Tax Computation Worksheet; Qualified Dividends and Capital
 * Gain Tax Worksheet; Schedule D Tax Worksheet; Foreign Earned Income Tax
 * Worksheet; Schedule J" (irs-2210-inst-2025::sec::line-14::b01).
 *
 * Column (d) is the year: the return's own tax on income (1040/taxOnIncome.ts,
 * schedule-j/form.ts). Columns (a)–(c) run the same worksheets on the period's
 * amounts, annualized (Pub. 505 Worksheets 2-8 and 2-9,
 * irs-pub-505-2025::sec::2025-annualized-estimated-tax-worksheet-line-10::b01,
 * ::2025-annualized-estimated-tax-worksheet-line-10-3::b01–b02).
 */

import type { AnnualizedPeriodFactValue } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import { foreignEarnedIncomeTax } from "../../worksheets/foreignEarnedIncomeTax.js";
import { computeQdcg, type QdcgInputs } from "../../worksheets/qdcg.js";
import { computeScheduleDTax } from "../../worksheets/scheduleDTax.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { taxOnIncome } from "../1040/taxOnIncome.js";
import { files2555 } from "../2555/results.js";
import type { GainShare } from "../schedule-j/baseYearTax.js";
import { filesScheduleJ, scheduleJLinesWith, scheduleJTax } from "../schedule-j/form.js";
import type { ReturnAccessor } from "./returnAmounts.js";

type Tax = number | Unsupported | undefined;

const SCHEDULE_D_EXCESS =
  "Schedule AI line 14: a capital gain excess on the Schedule D Tax Worksheet with Form 2555 (Pub. 505 Worksheet 2-9) is not modeled, as on Form 1040 line 16.";
const ELECTED_CAPITAL_GAIN =
  "Schedule AI line 14 with Schedule J: the election treats part of the farm income as net capital gain (line 2b), and the period's share of it is not stated.";

/* A period's amounts for line 14, annualized. */
export interface PeriodTaxInputs {
  taxable: number;
  qualifiedDividends: number;
  netCapitalGain: number;
  twentyEightPercentRateGain: number;
  unrecapturedSection1250Gain: number;
  /* Worksheet 2-9 line 2; undefined without Form 2555. */
  foreignExcluded?: number;
  filingStatus: FilingStatus;
}

function qdcgInputs(inputs: PeriodTaxInputs, taxableIncome: number): QdcgInputs {
  return {
    taxableIncome,
    qualifiedDividends: inputs.qualifiedDividends,
    netLongTermGain: inputs.netCapitalGain,
    filingStatus: inputs.filingStatus,
    taxYear: 2025,
  };
}

/* The Schedule D Tax Worksheet, when the period has a 28% rate gain or unrecaptured section 1250 gain. */
function scheduleDTax(inputs: PeriodTaxInputs, taxableIncome: number) {
  const applies =
    inputs.netCapitalGain > 0 &&
    (inputs.twentyEightPercentRateGain > 0 || inputs.unrecapturedSection1250Gain > 0);
  if (!applies) return undefined;
  return computeScheduleDTax({
    taxableIncome,
    qualifiedDividends: inputs.qualifiedDividends,
    form4952Line4g: 0,
    form4952Line4e: 0,
    scheduleDLine15: inputs.netCapitalGain,
    scheduleDLine16: inputs.netCapitalGain,
    scheduleDLine18: inputs.twentyEightPercentRateGain,
    scheduleDLine19: inputs.unrecapturedSection1250Gain,
    filingStatus: inputs.filingStatus,
  });
}

/*
 * Worksheet 2-9: the tax on line 13 plus the exclusion, less the tax on the
 * exclusion. Line 2b (itemized deductions related to the exclusion) is the
 * year's gap: column (d) makes it one (1040/foreignEarnedIncomeTax.ts).
 */
function foreignTax(inputs: PeriodTaxInputs, excluded: number): number | Unsupported {
  const lines = foreignEarnedIncomeTax(qdcgInputs(inputs, inputs.taxable), {
    line2a: excluded,
    line2b: 0,
  });
  const bySchedule = scheduleDTax(inputs, lines.line3);
  if (bySchedule === undefined) return lines.line6;
  if ((bySchedule.breakdown.line10 ?? 0) - inputs.taxable > 0)
    return unsupported(SCHEDULE_D_EXCESS);
  return atLeast(0, bySchedule.tax - lines.line5);
}

/* Line 14 of a period without Schedule J, as Form 1040 line 16 picks its worksheet. */
export function periodTaxOnIncome(inputs: PeriodTaxInputs): number | Unsupported {
  if (inputs.foreignExcluded !== undefined && inputs.taxable > 0) {
    return foreignTax(inputs, inputs.foreignExcluded);
  }
  const bySchedule = scheduleDTax(inputs, inputs.taxable);
  return bySchedule?.tax ?? computeQdcg(qdcgInputs(inputs, inputs.taxable)).tax;
}

/* The period's gains with Schedule J's base-year share taken out. */
const lessShare = (inputs: PeriodTaxInputs, left: GainShare): PeriodTaxInputs => ({
  ...inputs,
  netCapitalGain: atLeast(0, inputs.netCapitalGain - left.netCapitalGain),
  unrecapturedSection1250Gain: atLeast(
    0,
    inputs.unrecapturedSection1250Gain - left.unrecapturedSection1250Gain,
  ),
});

/* One period's line 14: with Schedule J when the period has elected farm income. */
function periodTax(
  form: ReturnAccessor,
  info: Form1040FilingInfo,
  period: AnnualizedPeriodFactValue,
  inputs: PeriodTaxInputs,
  factor: number,
): Tax {
  const elected = atLeast(0, roundDollars((period.electedFarmIncome ?? 0) * factor));
  if (!filesScheduleJ(info) || info.scheduleJ === undefined || elected === 0) {
    return periodTaxOnIncome(inputs);
  }
  if ((info.scheduleJ.election.netCapitalGain ?? 0) > 0) return unsupported(ELECTED_CAPITAL_GAIN);
  const view: ReturnAccessor = { "form-1040.line.15": inputs.taxable };
  const answers = { ...info.scheduleJ, election: { electedFarmIncome: elected } };
  const lines = scheduleJLinesWith(view, answers, (amount, left) =>
    periodTaxOnIncome({ ...lessShare(inputs, left), taxable: amount }),
  );
  return lines?.line23;
}

/* A period's amounts annualized, for line 14. */
function periodInputs(
  info: Form1040FilingInfo,
  period: AnnualizedPeriodFactValue,
  taxable: number,
  factor: number,
): PeriodTaxInputs {
  const annualize = (amount: number | undefined) =>
    atLeast(0, roundDollars((amount ?? 0) * factor));
  return {
    taxable,
    qualifiedDividends: annualize(period.qualifiedDividends),
    netCapitalGain: annualize(period.netCapitalGain),
    twentyEightPercentRateGain: annualize(period.twentyEightPercentRateGain),
    unrecapturedSection1250Gain: annualize(period.unrecapturedSection1250Gain),
    foreignExcluded: files2555(info) ? annualize(period.foreignExcludedIncome) : undefined,
    filingStatus: info.filingStatus as FilingStatus,
  };
}

/* Column (d): the return's own tax on line 13 (Schedule J's line 23 when it files). */
function yearTax(form: ReturnAccessor, info: Form1040FilingInfo, taxable: number): Tax {
  return filesScheduleJ(info) ? scheduleJTax(form, info) : taxOnIncome(form, info, taxable);
}

/*
 * Line 14 of every column, before the section 1062 reduction: the first gap,
 * or undefined while one waits. `taxable` is line 13 of columns (a)–(d).
 */
export function lineFourteenTaxes(
  form: ReturnAccessor,
  info: Form1040FilingInfo,
  periods: readonly AnnualizedPeriodFactValue[],
  taxable: readonly number[],
  factors: readonly number[],
): number[] | Unsupported | undefined {
  const taxes: Tax[] = taxable.map((amount, index) =>
    index < periods.length
      ? periodTax(
          form,
          info,
          periods[index],
          periodInputs(info, periods[index], amount, factors[index]),
          factors[index],
        )
      : yearTax(form, info, amount),
  );
  const gap = taxes.find((tax): tax is Unsupported => typeof tax === "object");
  if (gap) return gap;
  if (taxes.some((tax) => tax === undefined)) return undefined;
  return taxes as number[];
}
