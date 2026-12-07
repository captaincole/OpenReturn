/*
 * Schedule E (Form 5471), pure: each published example with numbers
 * (Instructions for Form 5471, Rev. December 2025), then the totals, the
 * Schedule E-1 balances, the TOTAL schedule and the edges.
 */

import { describe, expect, it } from "vitest";
import type {
  ScheduleECategory,
  ScheduleEDeemedPaidTax,
  ScheduleEDirectTax,
} from "../../../../src/facts/index.js";
import { WAITING } from "../../../../src/federal/5471-schedule-e/cells.js";
import { categoryFigures, totalFigures } from "../../../../src/federal/5471-schedule-e/figures.js";
import {
  deemedPaidTaxes,
  directTaxFigures,
  disallowedFigures,
  dollarsOfTax,
  type CorporationTerms,
} from "../../../../src/federal/5471-schedule-e/lines.js";
import { rateText } from "../../../../src/federal/5471-schedule-e/rates.js";

const YEAR_2025 = { beginning: "2025-01-01", ending: "2025-12-31" };
const DOLLAR_TERMS: CorporationTerms = {
  functionalCurrency: "USD",
  period: YEAR_2025,
  exchangeRateElection: false,
};
const EURO_TERMS: CorporationTerms = { ...DOLLAR_TERMS, functionalCurrency: "EUR" };

const tax = (overrides: Partial<ScheduleEDirectTax>): ScheduleEDirectTax => ({
  payorName: "CFC1",
  payorId: "1000123",
  country: "XX",
  foreignTaxYearEnd: "2025-12-31",
  incomeSubjectToTax: 0,
  localCurrency: "USD",
  taxInLocalCurrency: 0,
  group: "tested",
  ...overrides,
});

const distribution = (overrides: Partial<ScheduleEDeemedPaidTax>): ScheduleEDeemedPaidTax => ({
  corporationName: "CFC2",
  corporationId: "CFC2REF",
  country: "XX",
  ptepGroup: "951a1A",
  ptepYear: 2024,
  ptepDistributed: 0,
  ptepInGroup: 0,
  groupTaxes: 0,
  ...overrides,
});

const figuresOf = (category: Partial<ScheduleECategory>, terms = DOLLAR_TERMS) =>
  categoryFigures({ code: "GEN", ...category }, terms);

describe("published examples", () => {
  it("the yen example: 30,255,400 yen at 108.8593 is $277,931 (::other-reporting-requirements::b02–b03)", () => {
    expect(rateText(108.8593)).toBe("108.8593");
    expect(dollarsOfTax(30255400, 108.8593)).toBe(277931);
  });

  it("CFC1: 10u on 50u of income at 1.0000 is $10 and 10u (::line-6-3::b01, b03)", () => {
    const figures = directTaxFigures(
      tax({ incomeSubjectToTax: 50, taxInLocalCurrency: 10 }),
      DOLLAR_TERMS,
    );
    expect(figures.incomeSubjectToTax).toBe(50);
    expect(figures.rate).toBe("1.0000");
    expect(figures.taxInDollars).toBe(10);
    expect(figures.taxInFunctionalCurrency).toBe(10);
    expect(figures.usTaxYearEnd).toBe("2025-12-31");
  });

  it("Example 1: CFC3's $20 on subpart F income is line 4 column (a) (::line-4-3::b01)", () => {
    const { earnings, section1Line5 } = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 20, group: "subpart_f" })],
    });
    expect(section1Line5).toBe(20);
    expect(earnings.line4.subpart_f).toBe(20);
    expect(earnings.line8.subpart_f).toBe(20);
  });

  it("Example 1: CFC2's $4 withholding on a PTEP distribution is line 4 column (e)(x) (::line-4-3::b02)", () => {
    const { earnings } = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 4, group: "951a1A" })],
    });
    expect(earnings.line4["951a1A"]).toBe(4);
    expect(earnings.line16["951a1A"]).toBe(4);
  });

  it("Example 2: CFC1 is deemed to pay the $4: Section 2 column (i) and line 6 column (e)(x) (::line-6-4::b01)", () => {
    const {
      deemedPaidTaxes: rows,
      section2Line5,
      earnings,
    } = figuresOf({
      deemedPaidTaxes: [distribution({ ptepDistributed: 36, ptepInGroup: 36, groupTaxes: 4 })],
    });
    expect(rows[0]?.taxesDeemedPaid).toBe(4);
    expect(section2Line5).toBe(4);
    expect(earnings.line6["951a1A"]).toBe(4);
  });

  it("Examples 2 and 3: -$4 on line 10 column (e)(x) clears the balance (::line-6-4::b01, ::line-10-2::b01)", () => {
    const { earnings } = figuresOf({
      earningsTaxes: {
        beginningBalance: { "951a1A": 4 },
        deemedPaidDistributions: { "951a1A": -4 },
      },
    });
    expect(earnings.line1c["951a1A"]).toBe(4);
    expect(earnings.line8["951a1A"]).toBe(4);
    expect(earnings.line16["951a1A"]).toBe(0);
  });

  it("Example 4: $4 moves from column (e)(x) to column (e)(iii) on line 11 (::line-11-2::b01)", () => {
    const { earnings } = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 4, group: "951a1A" })],
      earningsTaxes: { reclassified: { "959c1": 4, "951a1A": -4 } },
    });
    expect(earnings.line16["951a1A"]).toBe(0);
    expect(earnings.line16["959c1"]).toBe(4);
  });
});

describe("Part I", () => {
  it("line 5 and line 6 add the rows; column (m) is the stated amount for a third currency", () => {
    const figures = figuresOf(
      {
        directTaxes: [
          tax({ localCurrency: "EUR", taxInLocalCurrency: 886 }),
          tax({ localCurrency: "GBP", taxInLocalCurrency: 759, taxInFunctionalCurrency: 870 }),
          tax({ localCurrency: "USD", taxInLocalCurrency: 300, taxInFunctionalCurrency: 266 }),
        ],
      },
      EURO_TERMS,
    );
    expect(figures.directTaxes.map((row) => row.taxInDollars)).toEqual([1000, 1000, 300]);
    expect(figures.directTaxes.map((row) => row.taxInFunctionalCurrency)).toEqual([886, 870, 266]);
    expect(figures.section1Line5).toBe(2300);
    expect(figures.section1Line6).toBe(2022);
  });

  it("a required schedule with no taxes prints 0 on lines 5 and 6", () => {
    const figures = figuresOf({});
    expect([figures.section1Line5, figures.section1Line6]).toEqual([0, 0]);
    expect(figures.section2Line5).toBeUndefined();
  });

  it("column (m) for a third currency waits for the stated amount, and line 6 waits", () => {
    const figures = figuresOf(
      { directTaxes: [tax({ localCurrency: "GBP", taxInLocalCurrency: 759 })] },
      EURO_TERMS,
    );
    expect(figures.directTaxes[0]?.taxInFunctionalCurrency).toEqual(WAITING);
    expect(figures.section1Line6).toEqual(WAITING);
    expect(figures.waits).toBe(true);
  });

  it("an exception takes the H.10 rate of the payment date; with no date it waits", () => {
    const paid = directTaxFigures(
      tax({
        localCurrency: "EUR",
        taxInLocalCurrency: 24000,
        rateException: "paid_before_year",
        paidOn: "2024-12-16",
      }),
      EURO_TERMS,
    );
    // H.10 prints 1.0512 dollars per euro on 2024-12-16: 0.9513 euros per dollar.
    expect(paid.rate).toBe("0.9513");
    expect(paid.taxInDollars).toBe(25229);
    const undated = directTaxFigures(
      tax({ localCurrency: "EUR", taxInLocalCurrency: 24000, rateException: "cash_basis" }),
      EURO_TERMS,
    );
    expect(undated.taxInDollars).toEqual(WAITING);
  });

  it("the Part II section 986(a)(1)(D) election applies only to nonfunctional-currency taxes, supports provisional year-end spot rate and dollar-QBU-only scope (5471-schedule-e-F2)", () => {
    // Functional-currency tax (EUR for EUR CFC) still uses the average rate even when Part II election is true.
    const functional = directTaxFigures(
      tax({ localCurrency: "EUR", taxInLocalCurrency: 24000, paidOn: "2024-12-16" }),
      { ...EURO_TERMS, exchangeRateElection: true },
    );
    expect(functional.rate).toBe("0.8860");

    // Nonfunctional-currency tax (CHF for EUR CFC) uses the payment-date spot rate.
    const nonfunctionalPaid = directTaxFigures(
      tax({ localCurrency: "CHF", taxInLocalCurrency: 21000, paidOn: "2024-12-16" }),
      { ...EURO_TERMS, exchangeRateElection: true },
    );
    expect(nonfunctionalPaid.rate).toBe("0.8934");

    // Accrued-but-unpaid nonfunctional tax with useProvisionalYearEndRate uses the year-end spot rate (2025-12-31).
    const provisional = directTaxFigures(
      tax({
        localCurrency: "CHF",
        taxInLocalCurrency: 21000,
        useProvisionalYearEndRate: true,
      }),
      { ...EURO_TERMS, exchangeRateElection: true },
    );
    expect(provisional.rate).toMatch(/^\d+\.\d{4}$/);
    expect(provisional.rate).not.toBe("0.8310");

    // Dollar-QBU-only scope applies only when attributableToDollarQbu is true.
    const otherQbu = directTaxFigures(
      tax({ localCurrency: "CHF", taxInLocalCurrency: 21000, paidOn: "2024-12-16" }),
      {
        ...EURO_TERMS,
        exchangeRateElection: true,
        exchangeRateElectionScope: "dollar_qbu_only",
      },
    );
    expect(otherQbu.rate).toBe("0.8310");
    const dollarQbu = directTaxFigures(
      tax({
        localCurrency: "CHF",
        taxInLocalCurrency: 21000,
        paidOn: "2024-12-16",
        attributableToDollarQbu: true,
      }),
      {
        ...EURO_TERMS,
        exchangeRateElection: true,
        exchangeRateElectionScope: "dollar_qbu_only",
      },
    );
    expect(dollarQbu.rate).toBe("0.8934");
  });

  it("a fiscal year or an unsupported currency is a gap, never a guess", () => {
    const fiscal = directTaxFigures(tax({ localCurrency: "EUR", taxInLocalCurrency: 100 }), {
      ...EURO_TERMS,
      period: { beginning: "2024-07-01", ending: "2025-06-30" },
    });
    expect(fiscal.taxInDollars).toMatchObject({ unsupported: true });
    const peso = directTaxFigures(
      tax({ localCurrency: "ARS", taxInLocalCurrency: 100 }),
      EURO_TERMS,
    );
    expect(peso.taxInDollars).toMatchObject({ unsupported: true });
    expect(figuresOf({ directTaxes: [peso.row] }, EURO_TERMS).section1Line5).toMatchObject({
      unsupported: true,
    });
  });

  it("Section 2 column (i) is min(1, f / g) x (h), rounded, and 0 whenever f <= 0 or g <= 0 (5471-schedule-e-F3, 26 CFR 1.960-3(b)(4))", () => {
    expect(deemedPaidTaxes(450000, 1200000, 36000)).toBe(13500);
    expect(deemedPaidTaxes(1, 3, 100)).toBe(33);
    expect(deemedPaidTaxes(0, 0, 100)).toBe(0);
    expect(deemedPaidTaxes(5, 0, 100)).toBe(0);
    expect(deemedPaidTaxes(120, 100, 10000)).toBe(10000);
    expect(deemedPaidTaxes(50, -100, 10000)).toBe(0);
    expect(deemedPaidTaxes(-50, 100, 10000)).toBe(0);
  });
});

describe("Part III", () => {
  it("column (i) adds columns (c) to (h); line 4 translates line 3 at the average rate", () => {
    const row = disallowedFigures({
      payorName: "A",
      payorId: "1",
      section901kl: 1200,
      suspended: 2600,
    });
    expect(row.total).toBe(3800);
    const figures = figuresOf(
      { disallowedTaxes: [row.row, { payorName: "B", payorId: "2", section901m: 1500 }] },
      EURO_TERMS,
    );
    expect(figures.part3Line3).toBe(5300);
    expect(figures.part3Line4).toBe(5982); // 5,300 / 0.886
    // Schedule E-1 line 3b column (d): column (g) in dollars (::line-3b::b01).
    expect(figures.earnings.line3b.suspended).toBe(2935); // 2,600 / 0.886
  });
});

describe("Schedule E-1", () => {
  it("an unsuspended tax goes to line 3a only (decision 5471-schedule-e-1)", () => {
    const { earnings, section1Line5 } = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 7500, unsuspended: true, group: "subpart_f" })],
      earningsTaxes: { beginningBalance: { suspended: 7500 } },
    });
    expect(section1Line5).toBe(7500);
    expect(earnings.line3a.subpart_f).toBe(7500);
    expect(earnings.line3a.suspended).toBe(-7500);
    expect(earnings.line4.subpart_f).toBeUndefined();
    expect(earnings.line16.suspended).toBe(0);
    expect(earnings.line13.subpart_f).toBe(7500);
  });

  it("line 15 brings line 13 to zero in columns (a) to (c) (::line-15-2::b01)", () => {
    const { earnings } = figuresOf({
      directTaxes: [
        tax({ taxInLocalCurrency: 900, group: "tested" }),
        tax({ taxInLocalCurrency: 300, group: "residual" }),
      ],
      earningsTaxes: {
        deemedPaidInclusions: { tested: -100 },
        nonrecognitionCarryover: { residual: 50 },
      },
    });
    expect(earnings.line13.tested).toBe(800);
    expect(earnings.line15.tested).toBe(-800);
    expect(earnings.line13.residual).toBe(350);
    expect(earnings.line15.residual).toBe(-350);
    expect(earnings.line15.subpart_f).toBeUndefined();
  });

  it("a stated amount in a shaded box is not read", () => {
    const { earnings } = figuresOf({
      earningsTaxes: { beginningBalance: { tested: 500 }, deemedPaidInclusions: { residual: -9 } },
    });
    expect(earnings.line1a.tested).toBeUndefined();
    expect(earnings.line13.tested).toBeUndefined();
    expect(earnings.line13.residual).toBeUndefined();
  });

  it("line 8 combines lines 1c through 7 and line 16 lines 8 through 12", () => {
    const { earnings } = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 25, group: "951A" })],
      deemedPaidTaxes: [
        distribution({ ptepGroup: "951A", ptepDistributed: 1, ptepInGroup: 2, groupTaxes: 10 }),
      ],
      earningsTaxes: {
        beginningBalance: { "951A": 100 },
        beginningAdjustments: { "951A": 10 },
        redetermination: { "951A": -5 },
        suspendedUnderAntiSplitter: { "951A": -3 },
        nonrecognitionCarryover: { "951A": 7 },
        otherAdjustments: { "951A": 2 },
        deemedPaidDistributions: { "951A": -20 },
        reclassified: { "951A": -4 },
        other: { "951A": -1 },
      },
    });
    expect(earnings.line8["951A"]).toBe(100 + 10 - 5 - 3 + 25 + 7 + 5 + 2);
    expect(earnings.line16["951A"]).toBe(141 - 20 - 4 - 1);
  });
});

describe("the TOTAL schedule (decision 5471-schedule-e-2)", () => {
  it("lists every row and adds each box of the categories", () => {
    const general = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 100, group: "tested" })],
      earningsTaxes: { beginningBalance: { "951A": 40 } },
    });
    const passive = figuresOf({
      directTaxes: [tax({ taxInLocalCurrency: 30, group: "subpart_f" })],
      earningsTaxes: { beginningBalance: { "951A": 2 } },
    });
    const all = totalFigures([general, passive]);
    expect(all.directTaxes).toHaveLength(2);
    expect(all.section1Line5).toBe(130);
    expect(all.earnings.line4.tested).toBe(100);
    expect(all.earnings.line4.subpart_f).toBe(30);
    expect(all.earnings.line16["951A"]).toBe(42);
    expect(all.earnings.line15.tested).toBe(-100);
  });
});
