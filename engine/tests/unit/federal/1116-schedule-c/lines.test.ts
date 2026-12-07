/*
 * Schedule C (Form 1116) arithmetic (federal/1116-schedule-c/lines.ts and
 * plan.ts): the published examples with numbers, then limit tests that need
 * no source (a subtotal equals its rows, each part's printed limit, each edge).
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignTaxRedeterminationFact,
  ForeignTaxRedeterminationValue,
} from "../../../../src/facts/index.js";
import {
  rateOf,
  redeterminedForeignTaxes,
  rowAmounts,
  subtotalOf,
  twoYearRuleDate,
  type RowInput,
} from "../../../../src/federal/1116-schedule-c/lines.js";
import {
  CASH_BASIS_GAP,
  TWO_YEAR_RULE_CASH_BASIS_GAP,
  hasPartVAnswers,
  isGap,
  partIIIRows,
  partIVRows,
  partVRows,
  reportsContest,
  scheduleCCopies,
  yearBlocks,
  type PartIIIRow,
  type PartIVRow,
  type PartVContestFact,
  type PartVRow,
  type PlanInputs,
  type YearBlock,
} from "../../../../src/federal/1116-schedule-c/plan.js";

const BASE: ForeignTaxRedeterminationValue = {
  change: "increase",
  category: "general",
  relationBackYearEnd: "12/31/2024",
  payorName: "Payor",
  payorId: "00-0000001",
  country: "FR",
  date: "06/30/2025",
  foreignTaxYearEnd: "12/31/2024",
  payorIncomeSubjectToTax: 100000,
  amountInLocalCurrency: 1000,
  originalExchangeRate: "1",
  taxReportedOnOriginalReturn: 10000,
};

let next = 0;
const row = (
  value: Partial<ForeignTaxRedeterminationValue> = {},
): ForeignTaxRedeterminationFact => ({
  key: `foreign_tax_redetermination.row-${(next += 1)}`,
  value: { ...BASE, ...value },
});

const input = (value: Partial<RowInput> = {}): RowInput => ({ ...BASE, ...value });

const ORIGINAL = {
  foreignTaxesOnOriginalReturn: 0,
  creditOnOriginalReturn: 0,
  usTaxOnOriginalReturn: 0,
};
const plan = (overrides: Partial<PlanInputs> = {}): PlanInputs => ({
  claimAccrued: true,
  originalReturn: () => ORIGINAL,
  ...overrides,
});

describe("published examples", () => {
  it("irs-1116-schc-inst-2025 who-must-file::b03: a year 3 assessment of a year 1 tax goes under year 1", () => {
    // $2 million taken into account in year 1; Country X assesses $1 million more in year 3.
    const assessment = row({
      relationBackYearEnd: "12/31/2023",
      date: "05/01/2025",
      foreignTaxYearEnd: "12/31/2023",
      amountInLocalCurrency: 1000000,
      taxReportedOnOriginalReturn: 2000000,
    });
    const blocks = yearBlocks("Part I", [assessment]) as YearBlock[];
    expect(blocks.map((block) => block.yearEnd)).toEqual(["12/31/2023"]);
    expect(blocks[0]!.subtotal).toEqual({ col10: 1000000, col11: 2000000, col12: 3000000 });
    const original = { ...ORIGINAL, foreignTaxesOnOriginalReturn: 2000000 };
    const [partIII] = partIIIRows(
      "general",
      [assessment],
      plan({ originalReturn: () => original }),
    ) as PartIIIRow[];
    expect(partIII).toMatchObject({ yearEnd: "12/31/2023", redetermined: 3000000 });
  });

  it("irs-pub-514-2025 notice-to-the-irs-of-redetermination::b08: $3,000 paid, a $500 refund taxed $100 lowers the tax by $400", () => {
    const refund = input({
      change: "decrease",
      amountInLocalCurrency: 500 - 100,
      taxReportedOnOriginalReturn: 3000,
    });
    expect(rowAmounts(refund)).toMatchObject({ col10: 400, col11: 3000, col12: 2600 });
    expect(redeterminedForeignTaxes(3000, [], [400])).toBe(2600);
  });
});

describe("one payor row", () => {
  it("column 10 divides column 7 by column 9 and rounds to the dollar", () => {
    // 3,150 euros at 0.9243 euros to the dollar: 3,407.98 → 3,408.
    expect(
      rowAmounts(input({ amountInLocalCurrency: 3150, originalExchangeRate: "0.9243" }))?.col10,
    ).toBe(3408);
    // 270,000 yen at 151.4: 1,783.36 → 1,783.
    expect(
      rowAmounts(input({ amountInLocalCurrency: 270000, originalExchangeRate: "151.4" }))?.col10,
    ).toBe(1783);
    // Half a dollar goes up: 101 at 2 is 50.50 → 51.
    expect(
      rowAmounts(input({ amountInLocalCurrency: 101, originalExchangeRate: "2" }))?.col10,
    ).toBe(51);
  });

  it("column 12 adds in Part I and subtracts in Part II", () => {
    expect(rowAmounts(input({ change: "increase" }))?.col12).toBe(11000);
    expect(rowAmounts(input({ change: "decrease" }))?.col12).toBe(9000);
  });

  it("column 8: stated, else column 7 for a local-currency payor, else column 10", () => {
    const local = input({ amountInLocalCurrency: 880, originalExchangeRate: "0.7827" });
    expect(rowAmounts({ ...local, payorFunctionalCurrency: "local" })?.col8).toBe(880);
    expect(rowAmounts(local)?.col8).toBe(1124);
    expect(rowAmounts({ ...local, amountInFunctionalCurrency: 1010.4 })?.col8).toBe(1010);
  });

  it("column 6 translates payor income from local currency to U.S. dollars via column 9 (1116-schedule-c-F1)", () => {
    expect(
      rowAmounts(input({ payorIncomeSubjectToTax: 6800000, originalExchangeRate: "151.4" }))?.col6,
    ).toBe(44914);
    expect(
      rowAmounts(input({ payorIncomeSubjectToTax: 118400, originalExchangeRate: "0.9243" }))?.col6,
    ).toBe(128097);
  });

  it("a column 9 that is not a rate above 0 leaves the amounts blank", () => {
    for (const printed of ["", "0", "-1.2", "abc"]) expect(rateOf(printed)).toBeUndefined();
    expect(rowAmounts(input({ originalExchangeRate: "0" }))).toBeUndefined();
    expect(rateOf(" 0.9243 ")).toBe(0.9243);
  });
});

describe("subtotals and Part III", () => {
  it("a subtotal is the sum of its rows, and column 12 is column 10 plus column 11", () => {
    const rows = [input({ amountInLocalCurrency: 1234 }), input({ amountInLocalCurrency: 5678 })];
    const total = subtotalOf(rows.map(rowAmounts))!;
    expect(total).toEqual({ col10: 6912, col11: 20000, col12: 26912 });
    expect(total.col12).toBe(total.col10 + total.col11);
  });

  it("a row that waits for its rate makes the subtotal wait", () => {
    expect(subtotalOf([rowAmounts(input()), undefined])).toBeUndefined();
  });

  it("Part III column 2 is the earlier return's taxes plus the increases less the decreases", () => {
    expect(redeterminedForeignTaxes(38020, [3408, 1124, 1783], [383])).toBe(43952);
    expect(redeterminedForeignTaxes(500, [], [])).toBe(500);
  });
});

describe("the 2-year rule date", () => {
  it("is 24 months after the end of the relation back year", () => {
    expect(twoYearRuleDate("12/31/2023")).toBe("12/31/2025");
    expect(twoYearRuleDate("06/30/2023")).toBe("06/30/2025");
  });

  it("counts from the U.S. tax year in column 1, not the foreign tax year in column 5", () => {
    const [block] = yearBlocks("Part II", [
      row({
        change: "decrease",
        relationBackYearEnd: "12/31/2023",
        foreignTaxYearEnd: "04/05/2023",
        date: undefined,
        twoYearRule: true,
      }),
    ]) as YearBlock[];
    expect(block.rows[0].date).toBe("12/31/2025");
    expect(block.rows[0].foreignTaxYearEnd).toBe("04/05/2023");
  });

  it("a February 29 lands on February 28; a date not MM/DD/YYYY gives none", () => {
    expect(twoYearRuleDate("02/29/2024")).toBe("02/28/2026");
    expect(twoYearRuleDate("2024-12-31")).toBeUndefined();
  });
});

describe("what each part prints", () => {
  it("relation back years run most recent first, each payor under its year", () => {
    const blocks = yearBlocks("Part I", [
      row({ relationBackYearEnd: "12/31/2022" }),
      row({ relationBackYearEnd: "12/31/2024" }),
      row({ relationBackYearEnd: "12/31/2022" }),
    ]) as YearBlock[];
    expect(blocks.map((block) => [block.yearEnd, block.rows.length])).toEqual([
      ["12/31/2024", 1],
      ["12/31/2022", 2],
    ]);
  });

  it("three relation back years, or four payors in a year, are a gap: a statement", () => {
    const threeYears = ["12/31/2022", "12/31/2023", "12/31/2024"].map((end) =>
      row({ relationBackYearEnd: end }),
    );
    expect(isGap(yearBlocks("Part I", threeYears))).toBe(true);
    expect(isGap(partIIIRows("general", threeYears, plan()))).toBe(true);
    const fourPayors = [1, 2, 3, 4].map(() => row());
    expect(isGap(yearBlocks("Part II", fourPayors))).toBe(true);
    expect(isGap(yearBlocks("Part II", fourPayors.slice(0, 3)))).toBe(false);
  });

  it("Parts III and IV take the years of Parts I and II together", () => {
    const rows = partIIIRows(
      "general",
      [row({ relationBackYearEnd: "12/31/2023" }), row({ change: "decrease" })],
      plan(),
    );
    expect(isGap(rows) ? rows : rows.map((each) => each.yearEnd)).toEqual([
      "12/31/2024",
      "12/31/2023",
    ]);
  });

  it("Part III column 2 waits for the earlier return", () => {
    const [only] = partIIIRows(
      "general",
      [row()],
      plan({ originalReturn: () => undefined }),
    ) as Array<{
      redetermined: unknown;
    }>;
    expect(only!.redetermined).toBeUndefined();
  });

  it("an increase for a taxpayer who credits taxes when paid is a gap in Part I and Part III column 2", () => {
    const [copy] = scheduleCCopies(
      [row(), row({ change: "decrease" })],
      [],
      plan({ claimAccrued: false }),
    );
    expect(copy!.partI).toEqual(CASH_BASIS_GAP);
    expect(isGap(copy!.partII)).toBe(false);
    const [partIII] = copy!.partIII as Array<{ redetermined: unknown }>;
    expect(partIII!.redetermined).toEqual(CASH_BASIS_GAP);
  });

  it("Part IV includes otherAffectedYears separately from Part III and enforces its own >2-year gap (1116-schedule-c-F2)", () => {
    const withCarryover = row({
      relationBackYearEnd: "12/31/2023",
      otherAffectedYears: ["12/31/2024"],
    });
    const [copy] = scheduleCCopies([withCarryover], [], plan());
    const partIII = copy!.partIII as PartIIIRow[];
    expect(partIII.map((each) => each.yearEnd)).toEqual(["12/31/2023"]);
    const partIV = copy!.partIV as PartIVRow[];
    expect(partIV.map((each) => each.yearEnd)).toEqual(["12/31/2024", "12/31/2023"]);
    expect(
      (partIVRows("general", [withCarryover], plan()) as PartIVRow[]).map((each) => each.yearEnd),
    ).toEqual(["12/31/2024", "12/31/2023"]);

    const [threeAffected] = scheduleCCopies(
      [
        row({
          relationBackYearEnd: "12/31/2023",
          otherAffectedYears: ["12/31/2022"],
        }),
        row({ relationBackYearEnd: "12/31/2024" }),
      ],
      [],
      plan(),
    );
    expect(isGap(threeAffected!.partIII)).toBe(false);
    expect(isGap(threeAffected!.partIV)).toBe(true);
  });

  it("a Part II 2-year-rule deemed refund for a cash-basis taxpayer is a gap on that row, its subtotal, and its Part III row without blocking a cash refund in another year (1116-schedule-c-F7)", () => {
    const [copy] = scheduleCCopies(
      [
        row({ change: "decrease", relationBackYearEnd: "12/31/2024", date: "11/12/2025" }),
        row({
          change: "decrease",
          relationBackYearEnd: "12/31/2023",
          date: undefined,
          twoYearRule: true,
        }),
      ],
      [],
      plan({ claimAccrued: false }),
    );
    expect(isGap(copy!.partII)).toBe(false);
    const [block2024, block2023] = copy!.partII as YearBlock[];
    expect(block2024!.rows[0]!.gap).toBeUndefined();
    expect(isGap(block2024!.subtotal)).toBe(false);
    expect(block2023!.rows[0]!.gap).toEqual(TWO_YEAR_RULE_CASH_BASIS_GAP);
    expect(block2023!.subtotal).toEqual(TWO_YEAR_RULE_CASH_BASIS_GAP);
    const [partIII2024, partIII2023] = copy!.partIII as PartIIIRow[];
    expect(typeof partIII2024!.redetermined).toBe("number");
    expect(partIII2023!.redetermined).toEqual(TWO_YEAR_RULE_CASH_BASIS_GAP);
  });
});

const contest = (value: Partial<PartVContestFact["value"]> = {}): PartVContestFact => ({
  key: `contested_foreign_tax.c-${(next += 1)}`,
  value: {
    category: "general",
    relationBackYearEnd: "12/31/2024",
    payorName: "Payor",
    referenceId: "REF1",
    country: "FR",
    provisionalCredit: 1000.6,
    resolved: false,
    ...value,
  },
});

describe("Part V", () => {
  it("columns 8 to 10 print only for a resolved contest, and only an amount above 0", () => {
    const [open, done] = partVRows([
      contest({ dateResolved: "03/01/2025", taxRefunded: 50 }),
      contest({
        resolved: true,
        dateResolved: "03/01/2025",
        taxRefunded: 0,
        additionalTaxPaid: 75.5,
      }),
    ]) as PartVRow[];
    expect(open).toMatchObject({
      provisionalCredit: 1001,
      dateResolved: undefined,
      taxRefunded: undefined,
    });
    expect(done).toMatchObject({
      dateResolved: "03/01/2025",
      taxRefunded: undefined,
      additionalTaxPaid: 76,
    });
  });

  it("is reported through the year the contest is resolved, not after", () => {
    expect(reportsContest(contest(), 2025)).toBe(true);
    expect(reportsContest(contest({ resolved: true, dateResolved: "12/31/2025" }), 2025)).toBe(
      true,
    );
    expect(reportsContest(contest({ resolved: true, dateResolved: "11/30/2024" }), 2025)).toBe(
      false,
    );
  });

  it("starts the year after the Form 7204 election: a contest of this year is not reported", () => {
    // purpose-of-schedule::b03: "For each tax year following the year in which a provisional foreign tax credit election is made".
    expect(reportsContest(contest({ relationBackYearEnd: "12/31/2025" }), 2025)).toBe(false);
    expect(reportsContest(contest({ relationBackYearEnd: "12/31/2025" }), 2026)).toBe(true);
    expect(reportsContest(contest({ relationBackYearEnd: "2024" }), 2025)).toBe(false);
  });

  it("six contested taxes are a gap: the form prints five", () => {
    expect(isGap(partVRows([1, 2, 3, 4, 5].map(() => contest())))).toBe(false);
    expect(isGap(partVRows([1, 2, 3, 4, 5, 6].map(() => contest())))).toBe(true);
  });

  it("uses electionYear when present so a 2025 accrual-basis election for an earlier relation-back year starts in 2026 (1116-schedule-c-F4)", () => {
    const accrual2025 = contest({
      relationBackYearEnd: "12/31/2023",
      electionYear: 2025,
    });
    expect(reportsContest(accrual2025, 2025)).toBe(false);
    expect(reportsContest(accrual2025, 2026)).toBe(true);
    const accrual2024 = contest({
      relationBackYearEnd: "12/31/2023",
      electionYear: 2024,
    });
    expect(reportsContest(accrual2024, 2025)).toBe(true);
  });

  it("treats a contest resolved after taxYear as ongoing on taxYear's Part V (1116-schedule-c-F5)", () => {
    const resolved2026 = contest({
      resolved: true,
      dateResolved: "02/15/2026",
      taxRefunded: 400,
      additionalTaxPaid: 100,
    });
    expect(reportsContest(resolved2026, 2025)).toBe(true);
    const [in2025] = partVRows([resolved2026], 2025) as PartVRow[];
    expect(in2025).toMatchObject({
      resolved: false,
      dateResolved: undefined,
      taxRefunded: undefined,
      additionalTaxPaid: undefined,
    });
    const [in2026] = partVRows([resolved2026], 2026) as PartVRow[];
    expect(in2026).toMatchObject({
      resolved: true,
      dateResolved: "02/15/2026",
      taxRefunded: 400,
      additionalTaxPaid: 100,
    });
  });

  it("requires categoryCountry for section_901j and treaty_resourced contests (1116-schedule-c-F6)", () => {
    expect(hasPartVAnswers(contest({ category: "section_901j", categoryCountry: undefined }))).toBe(
      false,
    );
    expect(hasPartVAnswers(contest({ category: "section_901j", categoryCountry: "IR" }))).toBe(
      true,
    );
    expect(
      hasPartVAnswers(contest({ category: "treaty_resourced", categoryCountry: undefined })),
    ).toBe(false);
    expect(hasPartVAnswers(contest({ category: "treaty_resourced", categoryCountry: "GM" }))).toBe(
      true,
    );
  });
});

describe("the copies", () => {
  it("one for each category in box order, and one for each treaty country", () => {
    const copies = scheduleCCopies(
      [
        row({ category: "treaty_resourced", categoryCountry: "UK" }),
        row({ category: "general" }),
        row({ category: "treaty_resourced", categoryCountry: "GM" }),
        row({ category: "passive", categoryCountry: "GM" }),
      ],
      [contest({ category: "section_951a" })],
      plan(),
    );
    expect(copies.map((copy) => [copy.copyId, copy.categoryCountry])).toEqual([
      ["section_951a", undefined],
      ["passive", undefined],
      ["general", undefined],
      ["treaty_resourced_gm", "GM"],
      ["treaty_resourced_uk", "UK"],
    ]);
  });
});
