/*
 * Schedule A (Form 8978)'s pure rules: the rows, the printed lines and the
 * schedules. Published examples of irs-8978-inst-2025 first, then limit
 * tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type {
  Form8986Adjustment,
  Form8986FactValue,
  PartnerAdjustmentYearFactValue,
  PartnerAttributeAdjustment,
} from "../../../../src/facts/index.js";
import {
  pagesOf,
  printedLines,
  ROWS_PER_PART,
} from "../../../../src/federal/8978-schedule-a/pages.js";
import {
  attributeRow,
  columnTotals,
  rowDescription,
  trackingNumberOf,
} from "../../../../src/federal/8978-schedule-a/rows.js";
import {
  placeStatement,
  planForms,
  type PlacedStatement,
} from "../../../../src/federal/8978/plan.js";

const statement = (value: Partial<Form8986FactValue>): Form8986FactValue => ({
  submitter: "audited_partnership",
  returnType: "1065",
  partnershipName: "Test Partners LP",
  partnershipTin: "00-0000001",
  reviewYearEnded: "2021-12-31",
  dateFurnished: "2025-06-08",
  adjustments: [],
  ...value,
});

const placed = (value: Partial<Form8986FactValue>, key = "form_8986.test"): PlacedStatement => {
  const result = placeStatement({ key, value: statement(value) });
  if (typeof result === "string") throw new Error(result);
  return result;
};

const year = (value: Partial<PartnerAdjustmentYearFactValue> & { taxYear: number }) =>
  ({
    totalIncome: 0,
    totalDeductions: 0,
    totalCredits: 0,
    totalIncomeTax: 0,
    bbaAudit: { incomeTax: 0 },
    ...value,
  }) as PartnerAdjustmentYearFactValue;

const yearsOf = (...values: PartnerAdjustmentYearFactValue[]) =>
  new Map(values.map((value) => [value.taxYear, value]));

const income = (description: string, amount: number): PartnerAttributeAdjustment => ({
  source: "bba_audit",
  line: "income",
  description,
  amount,
});

const k1 = (lineNumber: string, lineTitle: string, netAdjustment: number): Form8986Adjustment => ({
  lineNumber,
  lineTitle,
  netAdjustment,
});

describe("Schedule A (Form 8978): published examples", () => {
  it('the Adjustments column: "Schedule K-1, line 1, Ordinary business income" (::specific-instructions-for-schedule-a::b01)', () => {
    expect(rowDescription(k1("1", "Ordinary business income", 50))).toBe(
      "Schedule K-1, line 1, Ordinary business income",
    );
  });

  it("Example 4 (Mary Johnson, ::inconsistent-positions::b02): line 1a $50, line 1b $30, line 2 $80 in column (a), 12/31/2023", () => {
    const mary = placed({
      trackingNumber: "TN-1",
      reviewYearEnded: "2023-12-31",
      adjustments: [k1("1", "Ordinary business income", 50)],
    });
    const plan = planForms(
      [mary],
      yearsOf(
        year({
          taxYear: 2023,
          attributeAdjustments: [
            income("Inconsistent position previously taken on line 1a item", 30),
          ],
        }),
      ),
    );
    const [page] = pagesOf(plan.copies[0]!);
    expect(page?.taxYears).toEqual([2023]);
    expect(
      page?.lines.income.map((line) => [line.description, line.trackingNumber, line.amounts]),
    ).toEqual([
      ["Schedule K-1, line 1, Ordinary business income", "TN-1", [50]],
      ["Inconsistent position previously taken on line 1a item", undefined, [30]],
    ]);
    expect(page?.totals[0]?.income).toBe(80);
    expect(plan.copies[0]?.columns[0]?.lines?.line1b).toBe(80);
  });

  it("Example 2 (Bill Jones, ::example-2-completing-form-8978-and-schedule-a-for::b01–b02): line 2 is 7,000 in 2021 and -3,000 in 2022; line 4 is -10,000", () => {
    const bill = placed({
      adjustments: [
        k1("1", "Ordinary business income", 15_000),
        k1("13", "Other deductions", -10_000),
        k1("9a", "Net long-term capital gain", -6_000),
      ],
    });
    const years = yearsOf(
      year({
        taxYear: 2021,
        attributeAdjustments: [
          income("Capital loss limit", 3_000),
          income("Suspended passive activity loss allowed", -5_000),
        ],
      }),
      year({ taxYear: 2022, attributeAdjustments: [income("Capital loss carryover", -3_000)] }),
    );
    const [page] = pagesOf(planForms([bill], years).copies[0]!);
    expect(page?.totals).toEqual([
      { income: 7_000, deductions: -10_000, credits: 0 },
      { income: -3_000, deductions: 0, credits: 0 },
    ]);
  });

  it("Example 3 (Frank Smith, ::example-3-completing-forms-8978-and-schedules-a-for::b01): an AAR schedule first, then the audit's, each for 2020", () => {
    const aar = placed({
      submitter: "aar_partnership",
      reviewYearEnded: "2020-12-31",
      adjustments: [k1("13", "Other deductions", 5_000)],
    });
    const audit = placed({
      reviewYearEnded: "2020-12-31",
      adjustments: [k1("1", "Ordinary", 10_000)],
    });
    const frank = year({ taxYear: 2020, aar: { incomeTax: 0 } });
    const pages = planForms([audit, aar], yearsOf(frank)).copies.flatMap(pagesOf);
    expect(pages.map((page) => [page.source, page.taxYears])).toEqual([
      ["aar", [2020]],
      ["bba_audit", [2020]],
    ]);
    expect(pages.map((page) => page.totals[0])).toEqual([
      { income: 0, deductions: 5_000, credits: 0 },
      { income: 10_000, deductions: 0, credits: 0 },
    ]);
  });
});

describe("Schedule A: the tracking number (::specific-instructions-for-schedule-a::b01, b02)", () => {
  it("the tracking number, else the audit control number, else the issuer's TIN", () => {
    expect(trackingNumberOf(statement({ trackingNumber: "T-1", auditControlNumber: "A-1" }))).toBe(
      "T-1",
    );
    expect(trackingNumberOf(statement({ trackingNumber: " ", auditControlNumber: "A-1" }))).toBe(
      "A-1",
    );
    expect(trackingNumberOf(statement({}))).toBe("00-0000001");
  });

  it("the issuer of a tiered statement is the pass-through partner of Part III", () => {
    const tiered = statement({
      submitter: "pass_through_of_audited",
      passThroughPartner: { name: "Tier LP", tin: "00-0000002", taxYearEnded: "2021-12-31" },
    });
    expect(trackingNumberOf(tiered)).toBe("00-0000002");
  });

  it("a partner-level amount has no tracking number", () => {
    expect(attributeRow(income("Carryover", -1)).trackingNumber).toBeUndefined();
  });
});

describe("Schedule A: rows, lines and schedules", () => {
  it("a row with no direct effect on taxable income prints in line 1 with 0 (the Schedule K-3 note)", () => {
    const rows = placed({
      adjustments: [k1("K3", "Foreign taxes", 300), k1("19", "Distributions", 5_000)],
    }).rows;
    expect(rows.map((row) => [row.part, row.description, row.amount])).toEqual([
      ["income", "Schedule K-3, Foreign taxes", 0],
      ["income", "Schedule K-1, line 19, Distributions", 0],
    ]);
  });

  it("Form 1065 Schedule K-1 box 6c dividend equivalents prints with 0 and adds $0 to Schedule A line 2 (8978-F16 / 8978-schedule-a-F2)", () => {
    const rows = placed({
      adjustments: [k1("6a", "Ordinary dividends", 1_000), k1("6c", "Dividend equivalents", 5_000)],
    }).rows;
    expect(rows.map((row) => [row.part, row.description, row.amount])).toEqual([
      ["income", "Schedule K-1, line 6a, Ordinary dividends", 1_000],
      ["income", "Schedule K-1, line 6c, Dividend equivalents", 0],
    ]);
    expect(columnTotals(rows)).toEqual({ income: 1_000, deductions: 0, credits: 0 });
  });

  it("each row prints in whole dollars, and the totals add the printed rows", () => {
    const rows = placed({ adjustments: [k1("1", "A", 100.5), k1("2", "B", 200.49)] }).rows;
    expect(rows.map((row) => row.amount)).toEqual([101, 200]);
    expect(columnTotals(rows).income).toBe(301);
  });

  it("the same item in two columns shares a line; twice in one column it takes two", () => {
    const carry = { part: "income" as const, description: "Carryover", amount: -1_000 };
    const lines = printedLines([[carry, carry], [carry]], "income");
    expect(lines.map((line) => line.amounts)).toEqual([
      [-1_000, -1_000],
      [-1_000, undefined],
    ]);
  });

  it("an eighth line of a part starts another schedule; the schedules' totals add to Form 8978 line 1b", () => {
    const rows = Array.from({ length: ROWS_PER_PART + 1 }, (_, index) =>
      k1("1", `Ordinary ${index + 1}`, 100 * (index + 1)),
    );
    const plan = planForms([placed({ adjustments: rows })], yearsOf(year({ taxYear: 2021 })));
    const pages = pagesOf(plan.copies[0]!);
    expect(pages.map((page) => page.lines.income.length)).toEqual([7, 1]);
    expect(pages.map((page) => page.totals[0]?.income)).toEqual([2_800, 800]);
    expect(plan.copies[0]?.columns[0]?.lines?.line1b).toBe(3_600);
    expect(pages[1]?.totals[0]).toEqual({ income: 800, deductions: 0, credits: 0 });
  });

  it("a fifth year makes a second Form 8978 and so a second schedule (::what-s-new::b02)", () => {
    const years = [2019, 2020, 2021, 2022, 2023].map((taxYear) =>
      year({ taxYear, attributeAdjustments: [income("Carryover", -100)] }),
    );
    const pages = planForms([], yearsOf(...years)).copies.flatMap(pagesOf);
    expect(pages.map((page) => page.taxYears)).toEqual([[2019, 2020, 2021, 2022], [2023]]);
    // One line holds the carryover in all four columns.
    expect(pages[0]?.lines.income).toHaveLength(1);
  });

  it("a column whose year fact is missing has its Form 8986 rows and no totals", () => {
    const plan = planForms([placed({ adjustments: [k1("1", "Ordinary", 500)] })], new Map());
    const [page] = pagesOf(plan.copies[0]!);
    expect(page?.lines.income[0]?.amounts).toEqual([500]);
    expect(page?.totals).toEqual([undefined]);
  });

  it("every part of every schedule holds at most seven lines", () => {
    const rows = Array.from({ length: 20 }, (_, index) => k1("13", `Deduction ${index}`, -index));
    const pages = pagesOf(
      planForms([placed({ adjustments: rows })], yearsOf(year({ taxYear: 2021 }))).copies[0]!,
    );
    expect(pages).toHaveLength(3);
    for (const page of pages)
      expect(page.lines.deductions.length).toBeLessThanOrEqual(ROWS_PER_PART);
  });
});
