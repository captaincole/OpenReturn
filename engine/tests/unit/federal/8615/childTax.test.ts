/*
 * Form 8615 lines 9, 15 and 17 on a whole return: the child's 28% rate gain
 * and unrecaptured section 1250 gain (law audit 8615-F17), the child's
 * Schedule J (8615-F18), and another child's Form 4952 election (8615-F19).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessPropertySaleFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  SECTION_1231_KEYS,
  type BusinessPropertySaleFactValue,
  type DividendFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import { taxByAmount } from "../../../../src/worksheets/qdcg.js";
import { base, evaluate, LINE, LINE_16, parentWith, UNSUPPORTED } from "./evaluate.js";

/* A single parent with $260,000 of ordinary taxable income: the 35% bracket, 15% on gains. */
const PARENT_35 = parentWith({
  filingStatus: "single",
  taxableIncome: 260_000,
  tax: taxByAmount(260_000, "single", 2025),
  qualifiedDividends: 0,
  netCapitalGain: 0,
  otherChildren: [],
});

const noInvestments = {
  [makeInterestFactKey("inland-empire-savings")]: undefined,
  [makeDividendFactKey("palouse-balanced")]: undefined,
};

const SHED = makeBusinessPropertySaleFactKey("storage-shed");
/* A rented storage building (made up): sold for its cost, $20,000 of straight-line depreciation. */
const shedSale: BusinessPropertySaleFactValue = {
  description: "Storage building",
  kind: "section_1250",
  dateAcquired: "2015-03-01",
  dateSold: "2025-06-01",
  grossSalesPrice: 200_000,
  costOrOtherBasis: 200_000,
  depreciationAllowed: 20_000,
};

/*
 * Wages $20,000 and $20,000 of unrecaptured section 1250 gain (Schedule D
 * lines 15, 16 and 19). Line 1 = 20,000, line 5 = 17,300, all net capital
 * gain (Worksheet #1). Line 9's Schedule D Tax Worksheet takes the 17,300
 * at 25% (line 11 = 20,000 × 17,300 / 20,000), so line 11 = 4,325, not
 * 15% (2,595). Line 14 = 24,250 − 17,300 = 6,950 holds the other 2,700 of
 * that gain, taxed at ordinary rates: 698, not 428 at 0%.
 */
function expectScheduleDWorksheet(run: ReturnType<typeof evaluate>) {
  expect(run.value("schedule-d.1.line.19_unrecaptured_sec1250_gain")).toBe(20_000);
  expect(run.value(LINE("5_net_unearned_income"))).toBe(17_300);
  expect(run.value(LINE("11_line_9_minus_line_10"))).toBe(4_325);
  expect(run.value(LINE("9_tax_worksheet_used_checkbox"))).toBe(true);
  expect(run.value(LINE("15_tax_on_line_14"))).toBe(698);
  expect(run.value(LINE("16_add_lines_13_15"))).toBe(5_023);
  expect(run.value(LINE("17_tax_on_line_4"))).toBe(taxByAmount(24_250, "single", 2025));
  expect(run.value(LINE("18_child_tax"))).toBe(5_023);
  expect(run.value(LINE_16)).toBe(5_023);
}

describe("Form 8615 and the child's unrecaptured section 1250 gain (8615-F17)", () => {
  it("from Form 4797: lines 9, 15 and 17 use the Schedule D Tax Worksheet", () => {
    const run = evaluate(
      {
        ...noInvestments,
        ...PARENT_35,
        [SHED]: shedSale,
        [SECTION_1231_KEYS.nonrecapturedLosses]: 0,
      },
      {},
      { [SHED]: "other", [SECTION_1231_KEYS.nonrecapturedLosses]: "other" },
    );
    expectScheduleDWorksheet(run);
  });

  it("from Form 1099-DIV box 2b: the same", () => {
    const dividends: DividendFactValue = {
      payerName: "Palouse Real Estate Fund",
      payerTin: "00-0008615",
      box1a: 0,
      box2a: 20_000,
      box2b: 20_000,
    };
    const run = evaluate({
      ...noInvestments,
      ...PARENT_35,
      [makeDividendFactKey("palouse-balanced")]: dividends,
    });
    expectScheduleDWorksheet(run);
  });

  it("line 17: the child's own Schedule D Tax Worksheet, 25% on the gain", () => {
    /*
     * A parent with no taxable income; wages $280,000 and the same gain.
     * Taxable income 284,250: the 264,250 of wages taxed at ordinary rates and
     * the $20,000 of gain at 25% (5,000), not 15% (3,000).
     */
    const W2 = makeW2FactKey("latah-creek-garden");
    const w2 = base.facts.find((fact) => fact.key === W2)!.value as W2FactValue;
    const run = evaluate(
      {
        ...noInvestments,
        ...parentWith({ taxableIncome: 0, tax: 0, otherChildren: [] }),
        [W2]: { ...w2, box1: 280_000, box3: 176_100, box5: 280_000 },
        [SHED]: shedSale,
        [SECTION_1231_KEYS.nonrecapturedLosses]: 0,
      },
      {},
      { [SHED]: "other", [SECTION_1231_KEYS.nonrecapturedLosses]: "other" },
    );
    const line17 = taxByAmount(264_250, "single", 2025) + 5_000;
    expect(run.value(LINE("17_tax_on_line_4"))).toBe(line17);
    expect(run.value(LINE("18_child_tax"))).toBe(line17);
  });
});

describe("Form 8615 and the child's Schedule J (8615-F18)", () => {
  it("lines 15 and 17 are gaps: Schedule J as a worksheet, and the child's own", () => {
    const run = evaluate({}, { "decisions.scope.must_file_schedule_j": true });
    expect(run.field(LINE("15_tax_on_line_14"))).toMatchObject(UNSUPPORTED);
    expect(run.field(LINE("17_tax_on_line_4"))).toMatchObject(UNSUPPORTED);
    expect(run.value(LINE("18_child_tax"))).toBeUndefined();
  });
});

describe("Form 8615 and another child's Form 4952 election (8615-F19)", () => {
  it("line 9 is a gap: the Schedule D Tax Worksheet takes every Form 4952", () => {
    const others = [
      { netUnearnedIncome: 3_400, qualifiedDividends: 900, electedInvestmentIncome: true },
    ];
    const run = evaluate(parentWith({ otherChildren: others }));
    expect(run.field(LINE("9_tax_on_line_8"))).toMatchObject(UNSUPPORTED);
    expect(run.value(LINE("18_child_tax"))).toBeUndefined();
  });

  it("without the election line 9 is figured", () => {
    const others = [
      { netUnearnedIncome: 3_400, qualifiedDividends: 900, electedInvestmentIncome: false },
    ];
    const run = evaluate(parentWith({ otherChildren: others }));
    expect(typeof run.value(LINE("9_tax_on_line_8"))).toBe("number");
  });
});
