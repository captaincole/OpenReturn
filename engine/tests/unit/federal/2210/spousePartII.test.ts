/*
 * Law audit 2210-F19: "If you're married and filing a joint return and both
 * you and your spouse had net earnings from self-employment, complete a
 * separate Part II for each spouse. Enter on line 15 of Schedule AI, Part I,
 * the combined amounts from line 36 of each spouse's Part II"
 * (irs-2210-inst-2025::sec::part-ii-annualized-self-employment-tax::b01;
 * usc-26-2025::sec::s6017::text). The finding's couple: the taxpayer has
 * $120,000 of wages and $120,000 of net earnings, the spouse no wages and
 * $120,000 of net earnings.
 */

import { describe, expect, it } from "vitest";
import {
  makeAnnualizedPeriodFactKey,
  makeBusinessFactKey,
  makeFarmFactKey,
  PRIOR_YEAR_KEYS,
  type AnnualizedPeriodFactValue,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form2210Info } from "../../../../src/federal/2210/outcome.js";
import { scheduleAIGap, yearColumnAmounts } from "../../../../src/federal/2210/returnAmounts.js";
import {
  scheduleAILines,
  type AnnualizedColumnInputs,
} from "../../../../src/federal/2210/scheduleAI.js";
import { evaluateScenario } from "../../../../src/index.js";
import { darlinScenario as darlin } from "../../../scenarios/synthetic/darlin/index.js";

const column = (share: number): AnnualizedColumnInputs => ({
  adjustedGrossIncome: 400000 * share,
  itemizedDeductions: 0,
  standardDeduction: 31500,
  qbiDeduction: 0,
  qualifiedDividends: 0,
  netCapitalGain: 0,
  otherTaxes: 0,
  credits: 0,
  selfEmployment: { netEarnings: 120000 * share, socialSecurityWages: 120000 * share },
  spouseSelfEmployment: { netEarnings: 120000 * share, socialSecurityWages: 0 },
});

describe("Schedule AI Part II for each spouse (2210-F19)", () => {
  it("column (d) line 15 adds each spouse's line 36: the spouse's wage base is the spouse's own", () => {
    const lines = scheduleAILines({
      columns: [column(0.25), column(5 / 12), column(2 / 3), column(1)],
      itemizes: false,
      filingStatus: "married_filing_jointly",
      requiredAnnualPayment: 60000,
    });
    // Taxpayer: 12.4% of $56,100 left of the base, 2.9% of $120,000; spouse: both on $120,000.
    expect(lines[3].partII?.line36).toBe(6956 + 3480);
    expect(lines[3].spousePartII?.line36).toBe(14880 + 3480);
    expect(lines[3].line15).toBe(6956 + 3480 + 14880 + 3480);
  });

  const couple = {
    filingStatus: "married_filing_jointly",
    mustFile: { "schedule-se": { value: true } },
    scheduleSEPeople: [
      { owner: "taxpayer", files: true, lines: {} },
      {
        owner: "spouse",
        files: true,
        lines: { "0.line.6": 110820, "0.line.8a": 0, "0.line.8d": 0 },
      },
    ],
  } as unknown as Form2210Info;
  const year = {
    "form-1040.line.11a": 400000,
    "form-1040.line.18": 60000,
    "form-1040.line.22": 60000,
    "schedule-se.0.line.6": 110820,
    "schedule-se.0.line.8a": 120000,
    "schedule-se.0.line.8d": 120000,
  };

  it("column (d) reads each spouse's Schedule SE", () => {
    const amounts = yearColumnAmounts(year, couple);
    expect(amounts?.selfEmploymentNetEarnings).toBe(110820);
    expect(amounts?.socialSecurityWages).toBe(120000);
    expect(amounts?.spouseSelfEmployment).toEqual({
      netEarnings: 110820,
      socialSecurityWages: 0,
    });
  });

  it("both spouses filing Schedule SE is no longer a gap", () => {
    expect(scheduleAIGap(year, couple)).toBeUndefined();
  });
});

/*
 * The same on a whole return. The base is darlin, a joint return, without its
 * ranch: the taxpayer's drafting business ($20,000 of profit, no wages) and the
 * spouse's survey business ($50,000, with $86,000 of W-2 wages). Column (d)
 * line 15 adds the two Part II line 36s, $2,826 and $7,065, as Schedule 2 line
 * 4 adds the two Schedules SE.
 */
const template = darlin.facts[0];
const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const business = (owner: "taxpayer" | "spouse", slug: string, receipts: number, supplies: number) =>
  fact("self_employment", makeBusinessFactKey(slug), {
    owner,
    activity: "Consulting",
    code: "541370",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue);
const quarter = (share: number): AnnualizedPeriodFactValue => ({
  adjustedGrossIncome: 20000 * share,
  selfEmploymentProfit: 2000 * share,
  socialSecurityWages: 0,
  spouseSelfEmploymentProfit: 5000 * share,
  spouseSocialSecurityWages: 86000 * share,
});

describe("Schedule AI Part II for each spouse on a whole return (2210-F19)", () => {
  it("column (d) line 15 is $9,891, the two Schedules SE", () => {
    const facts = [
      ...darlin.facts.filter((each) => each.key !== makeFarmFactKey("quellbrook-ranch")),
      business("taxpayer", "drafting", 25000, 5000),
      business("spouse", "survey", 60000, 10000),
      fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 30000),
      fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 200000),
      fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, true),
      fact("estimated_payments", makeAnnualizedPeriodFactKey("a"), quarter(0.1)),
      fact("estimated_payments", makeAnnualizedPeriodFactKey("b"), quarter(0.2)),
      fact("estimated_payments", makeAnnualizedPeriodFactKey("c"), quarter(0.4)),
    ];
    const result = evaluateScenario({
      filing: { id: "form-2210-spouses", taxYear: darlin.taxYear },
      facts,
      decisions: darlin.decisions,
      authEmail: null,
    });
    const line15 = result.forms
      .get("form-2210")
      ?.fields.find(
        (each) => each.fieldId === "form-2210.2.line.15_self_employment_tax_col_d",
      )?.result;
    expect(
      result.forms
        .get("schedule-2")
        ?.fields.find((each) => each.fieldId === "schedule-2.0.line.4_self_employment_tax")?.result,
    ).toMatchObject({ value: 9891 });
    expect(line15).toMatchObject({ ok: true, value: 9891 });
  });
});
