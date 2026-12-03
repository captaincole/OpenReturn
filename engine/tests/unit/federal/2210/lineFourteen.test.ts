/*
 * Schedule AI line 14, the tax on line 13 of each column: "Form 1040 or 1040-SR
 * filers can use the Tax Table; Tax Computation Worksheet; Qualified Dividends
 * and Capital Gain Tax Worksheet; Schedule D Tax Worksheet; Foreign Earned
 * Income Tax Worksheet; Schedule J" (irs-2210-inst-2025::sec::line-14::b01),
 * less 75% of a section 1062(a) applicable net tax liability (line-14::b02).
 * Line 16 of column (d) takes the other Form 1040 line 16 taxes (line-16::b01).
 * Law audit 2210-F14 to F18.
 */

import { describe, expect, it } from "vitest";
import {
  makeFarmAveragingBaseYearFactKey,
  type AnnualizedPeriodFactValue,
  type FarmAveragingBaseYearFactValue,
} from "../../../../src/facts/index.js";
import { taxOnIncome } from "../../../../src/federal/1040/taxOnIncome.js";
import {
  lineFourteenTaxes,
  periodTaxOnIncome,
  type PeriodTaxInputs,
} from "../../../../src/federal/2210/annualizedTax.js";
import { dayNumber } from "../../../../src/federal/2210/dates.js";
import type { Form2210Answers } from "../../../../src/federal/2210/filingInfo.js";
import type { Form2210Info } from "../../../../src/federal/2210/outcome.js";
import { scheduleAIInputs } from "../../../../src/federal/2210/scheduleAIInputs.js";
import { baseYears } from "../../../../src/federal/schedule-j/baseYears.js";
import { scheduleJLines } from "../../../../src/federal/schedule-j/form.js";
import { isUnsupported } from "../../../../src/lineAmount.js";
import type { ResolverInputs } from "../../../../src/resolverInputs.js";

const single = { filingStatus: "single" } as unknown as Form2210Info;

const period = (taxable: number, extra: Partial<PeriodTaxInputs> = {}): PeriodTaxInputs => ({
  taxable,
  qualifiedDividends: 0,
  netCapitalGain: 0,
  twentyEightPercentRateGain: 0,
  unrecapturedSection1250Gain: 0,
  filingStatus: "single",
  ...extra,
});

/* $250,000 of ordinary taxable income and a $100,000 gain: $350,000 on line 13. */
describe("line 14 by the Schedule D Tax Worksheet (2210-F14)", () => {
  it("a period's unrecaptured section 1250 gain is taxed at 25%: $82,063, not $72,063", () => {
    const gain = { netCapitalGain: 100000, unrecapturedSection1250Gain: 100000 };
    expect(periodTaxOnIncome(period(350000, gain))).toBe(82063);
    expect(periodTaxOnIncome(period(350000, { netCapitalGain: 100000 }))).toBe(72063);
  });

  it("a period's 28% rate gain: $85,063", () => {
    const gain = { netCapitalGain: 100000, twentyEightPercentRateGain: 100000 };
    expect(periodTaxOnIncome(period(350000, gain))).toBe(85063);
  });

  it("column (d) takes Form 1040's own worksheet: Schedule D line 19 gives $82,063", () => {
    const form = {
      "schedule-d.0.line.15_net_long_term_gain_loss": 100000,
      "schedule-d.1.line.16_combined_gain_loss": 100000,
      "schedule-d.1.line.19_unrecaptured_sec1250_gain": 100000,
    };
    expect(lineFourteenTaxes(form, single, [], [350000], [1])).toEqual([82063]);
  });

  it("column (a): the period's gains annualized by 4", () => {
    const quarter: AnnualizedPeriodFactValue = {
      adjustedGrossIncome: 0,
      netCapitalGain: 25000,
      unrecapturedSection1250Gain: 25000,
    };
    expect(lineFourteenTaxes({}, single, [quarter], [350000], [4])).toEqual([82063]);
  });
});

describe("line 14 with Form 2555 (2210-F15)", () => {
  const with2555 = {
    ...single,
    mustFile: { "form-2555": { value: true } },
  } as unknown as Form2210Info;

  it("$100,000 excluded and $50,000 taxable: tax on $150,000 less tax on $100,000", () => {
    expect(periodTaxOnIncome(period(50000, { foreignExcluded: 100000 }))).toBe(11933);
    expect(periodTaxOnIncome(period(50000))).toBe(5920);
  });

  it("column (a): the period's exclusion annualized by 4", () => {
    const quarter: AnnualizedPeriodFactValue = {
      adjustedGrossIncome: 0,
      foreignExcludedIncome: 25000,
    };
    expect(lineFourteenTaxes({}, with2555, [quarter], [50000], [4])).toEqual([11933]);
  });
});

const yearFact = (
  taxableIncome: number,
  sectionOneTax: number,
): FarmAveragingBaseYearFactValue => ({
  filingStatus: "single",
  taxableIncome,
  sectionOneTax,
});

describe("line 14 with Schedule J (2210-F16)", () => {
  const known = baseYears({
    factByKey: new Map([
      [makeFarmAveragingBaseYearFactKey(2022), yearFact(10000, 1000)],
      [makeFarmAveragingBaseYearFactKey(2023), yearFact(10000, 1000)],
      [makeFarmAveragingBaseYearFactKey(2024), yearFact(10000, 1000)],
    ]),
  } as unknown as ResolverInputs);
  if (known.kind !== "known") throw new Error("base years");
  const info = {
    ...single,
    mustFile: { "schedule-j": { value: true } },
    scheduleJ: { election: { electedFarmIncome: 60000 }, baseYears: known.years },
  } as unknown as Form2210Info;

  it("column (a): Schedule J on the annualized amounts, as the year's Schedule J would be", () => {
    const quarter: AnnualizedPeriodFactValue = { adjustedGrossIncome: 0, electedFarmIncome: 15000 };
    const year = scheduleJLines({ "form-1040.line.15": 120000 }, info, info.scheduleJ!);
    const [columnA] = lineFourteenTaxes({}, info, [quarter], [120000], [4]) as number[];
    expect(columnA).toBe(year?.line23);
    expect(columnA).toBeLessThan(periodTaxOnIncome(period(120000)) as number);
  });

  it("a period with no elected farm income: the regular tax", () => {
    const quarter: AnnualizedPeriodFactValue = { adjustedGrossIncome: 0 };
    expect(lineFourteenTaxes({}, info, [quarter], [120000], [4])).toEqual([
      periodTaxOnIncome(period(120000)),
    ]);
  });
});

/*
 * The finding's landowner: a qualified sale in the third period, $40,000 of
 * applicable net tax liability, so $30,000 comes off line 14 in columns (c)
 * and (d) only (2210-F17).
 */
const answers = (extra: Partial<Form2210Answers> = {}): Form2210Answers => ({
  estimatedPayments: [],
  noTwelveMonthReturn: false,
  annualizedPeriodsIncomplete: false,
  farmerTestWaits: false,
  annualizedPeriods: [
    { adjustedGrossIncome: 50000 },
    { adjustedGrossIncome: 80000 },
    { adjustedGrossIncome: 300000 },
  ],
  ...extra,
});

const yearReturn = (line16Extra: number) => {
  const base = {
    "form-1040.line.11a": 400000,
    "form-1040.line.12e": 15750,
    "form-1040.line.15": 384250,
    "form-1040.line.18": 0,
    "form-1040.line.22": 0,
  };
  const own = taxOnIncome(base, single, 384250) as number;
  return { ...base, "form-1040.line.16": own + line16Extra };
};

describe("line 14 less 75% of a section 1062(a) liability (2210-F17)", () => {
  const sale = answers({
    section1062NetTaxLiability: 40000,
    section1062IncomeDay: dayNumber("2025-07-10"),
  });

  it("columns (c) and (d) take $30,000 off; (a) and (b) do not", () => {
    const without = scheduleAIInputs(yearReturn(0), single, answers(), {
      line2: 0,
      refundableCredits: 0,
    });
    const withSale = scheduleAIInputs(yearReturn(0), single, sale, {
      line2: 0,
      refundableCredits: 0,
    });
    if (typeof without !== "object" || isUnsupported(without)) throw new Error("inputs");
    if (typeof withSale !== "object" || isUnsupported(withSale)) throw new Error("inputs");
    const cut = withSale.columns.map(
      (column, index) => (without.columns[index].line14 ?? 0) - (column.line14 ?? 0),
    );
    expect(cut).toEqual([0, 0, 30000, 30000]);
  });
});

describe("column (d) line 16 takes the other Form 1040 line 16 taxes (2210-F18)", () => {
  it("$5,000 of Form 8621 section 1291 tax on Form 1040 line 16 reaches line 16", () => {
    const inputs = scheduleAIInputs(yearReturn(5000), single, answers(), {
      line2: 0,
      refundableCredits: 0,
    });
    if (typeof inputs !== "object" || isUnsupported(inputs)) throw new Error("inputs");
    expect(inputs.columns[3].otherTaxes).toBe(5000);
  });

  it("Form 1040 line 16 a gap: Schedule AI is a gap", () => {
    const form = {
      ...yearReturn(0),
      "form-1040.line.16": { ok: false, reason: "x", unsupported: true },
    };
    const inputs = scheduleAIInputs(form, single, answers(), { line2: 0, refundableCredits: 0 });
    expect(isUnsupported(inputs)).toBe(true);
  });
});

/*
 * Law audit 2210-F20: "if ... you deducted Conservation Reserve Program
 * payments on your Schedule SE, use a separate Schedule SE as a worksheet to
 * calculate net earnings from self-employment for each period"
 * (irs-2210-inst-2025::sec::line-28::b01). A retiree's $10,000 of first-period
 * Schedule F profit is all CRP payments, so line 28 is 0, not $9,235.
 */
describe("Schedule AI line 28 less the period's CRP payments (2210-F20)", () => {
  it("the period's CRP payments come off its profit before the 92.35%", () => {
    const retiree = answers({
      annualizedPeriods: [
        {
          adjustedGrossIncome: 10000,
          selfEmploymentProfit: 10000,
          conservationReservePayments: 10000,
        },
        {
          adjustedGrossIncome: 20000,
          selfEmploymentProfit: 12000,
          conservationReservePayments: 10000,
        },
        { adjustedGrossIncome: 30000 },
      ],
    });
    const inputs = scheduleAIInputs(yearReturn(0), single, retiree, {
      line2: 0,
      refundableCredits: 0,
    });
    if (typeof inputs !== "object" || isUnsupported(inputs)) throw new Error("inputs");
    expect(inputs.columns[0].selfEmployment.netEarnings).toBe(0);
    expect(inputs.columns[1].selfEmployment.netEarnings).toBe(1847);
  });
});
