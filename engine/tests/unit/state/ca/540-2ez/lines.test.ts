/*
 * Form 540 2EZ arithmetic: the 2EZ Tables, the Dependent Tax Worksheet, the
 * senior exemption, the renter's credit and the balances. The table cases are
 * rows printed in FTB's three 2025 2EZ Table PDFs; the rest are the booklet's
 * stated rules and their edges (ca-540-2ez-booklet-2025).
 */

import { describe, expect, it } from "vitest";
import { ca2EZTableTop, lookupCa2EZTax } from "../../../../../src/data/ca2EZTaxTable.js";
import { balances, depositAmounts } from "../../../../../src/state/ca/540-2ez/balances.js";
import {
  DEPENDENT_INCOME_FLOOR,
  dependentMinimumWages,
  dependentWorksheetLine2,
  line17Tax,
  line18SeniorExemption,
  line21Tax,
  totalIncomeLimit,
} from "../../../../../src/state/ca/540-2ez/lines.js";
import {
  rentersCredit,
  rentersRecordComplete,
  type RentersCreditInputs,
} from "../../../../../src/state/ca/540-2ez/rentersCredit.js";

const NOBODY = { taxpayer: false, spouse: false };

describe("the 2025 2EZ Tables, rows as printed", () => {
  it.each([
    // [status, income, dependents, tax] — single pages 1, 2 and 5
    ["single", 0, 0, 0],
    ["single", 18956, 0, 0],
    ["single", 18957, 0, 2],
    ["single", 24400, 0, 110],
    ["single", 37500, 1, 8],
    ["single", 48600, 2, 6],
    ["single", 51800, 1, 673],
    ["single", 100000, 3, 3631],
    // joint pages 1, 4 and 10; a qualifying surviving spouse uses the same table
    ["married_filing_jointly", 37862, 0, 0],
    ["married_filing_jointly", 37863, 0, 2],
    ["married_filing_jointly", 87300, 3, 33],
    ["qualifying_surviving_spouse", 103700, 2, 1352],
    ["married_filing_jointly", 200000, 0, 10111],
    // head of household pages 1 and 3
    ["head_of_household", 26762, 0, 0],
    ["head_of_household", 26800, 0, 1],
    ["head_of_household", 59700, 1, 116],
    ["head_of_household", 72100, 2, 53],
  ] as const)("%s, $%d, %d dependents: $%d", (status, income, dependents, tax) => {
    expect(lookupCa2EZTax(income, status, dependents)).toBe(tax);
  });

  it("has no row above the table, for a fourth dependent or for married filing separately", () => {
    expect(lookupCa2EZTax(100001, "single", 0)).toBeUndefined();
    expect(lookupCa2EZTax(200001, "married_filing_jointly", 0)).toBeUndefined();
    expect(lookupCa2EZTax(50000, "single", 4)).toBeUndefined();
    expect(lookupCa2EZTax(50000, "married_filing_separately", 0)).toBeUndefined();
  });

  it("ends at the form's income limits", () => {
    expect(ca2EZTableTop("single")).toBe(totalIncomeLimit("single"));
    expect(ca2EZTableTop("head_of_household")).toBe(totalIncomeLimit("head_of_household"));
    expect(ca2EZTableTop("married_filing_jointly")).toBe(
      totalIncomeLimit("married_filing_jointly"),
    );
    expect(totalIncomeLimit("qualifying_surviving_spouse")).toBe(200000);
  });

  it("each dependent lowers the tax by the $475 exemption credit, never below 0", () => {
    for (const income of [30000, 45000, 60000, 99999]) {
      for (let dependents = 1; dependents <= 3; dependents++) {
        const fewer = lookupCa2EZTax(income, "single", dependents - 1)!;
        const more = lookupCa2EZTax(income, "single", dependents)!;
        expect(more).toBe(Math.max(0, fewer - 475));
      }
    }
  });
});

describe("line 17 and the Dependent Tax Worksheet (dependent-tax-worksheet::b01)", () => {
  it("is the table's tax when no one can claim the filer", () => {
    expect(line17Tax(24400, "single", 0, NOBODY)).toBe(110);
  });

  it("adds $153 for a single or head of household dependent", () => {
    expect(line17Tax(24400, "single", 0, { taxpayer: true, spouse: false })).toBe(263);
    expect(dependentWorksheetLine2("head_of_household", { taxpayer: true, spouse: false })).toBe(
      153,
    );
  });

  it("adds $306 when both spouses can be claimed, $153 when one can, $306 for a qualifying surviving spouse", () => {
    expect(
      dependentWorksheetLine2("married_filing_jointly", { taxpayer: true, spouse: true }),
    ).toBe(306);
    expect(
      dependentWorksheetLine2("married_filing_jointly", { taxpayer: false, spouse: true }),
    ).toBe(153);
    expect(
      dependentWorksheetLine2("qualifying_surviving_spouse", { taxpayer: true, spouse: false }),
    ).toBe(306);
    expect(line17Tax(37900, "married_filing_jointly", 0, { taxpayer: false, spouse: true })).toBe(
      155,
    );
  });

  it("is blank above the table", () => {
    expect(line17Tax(100001, "single", 0, NOBODY)).toBeUndefined();
  });
});

describe("lines 18 and 21", () => {
  it("line 18 is $153 for each senior, blank with none or with line 6 checked", () => {
    expect(line18SeniorExemption(1, false)).toBe(153);
    expect(line18SeniorExemption(2, false)).toBe(306);
    expect(line18SeniorExemption(0, false)).toBeUndefined();
    expect(line18SeniorExemption(2, true)).toBeUndefined();
  });

  it("line 21 is line 17 less line 20, never below 0", () => {
    expect(line21Tax(448, 273)).toBe(175);
    expect(line21Tax(100, 273)).toBe(0);
    expect(line21Tax(100, undefined)).toBe(100);
  });
});

describe("the dependent limits (check-the-table...::b03, line-6...::b01)", () => {
  it("states the income floors and the minimum wages", () => {
    expect(DEPENDENT_INCOME_FLOOR.single).toBe(18956);
    expect(DEPENDENT_INCOME_FLOOR.married_filing_jointly).toBe(37862);
    expect(DEPENDENT_INCOME_FLOOR.head_of_household).toBe(26762);
    expect(dependentMinimumWages("single")).toBe(5256);
    expect(dependentMinimumWages("head_of_household")).toBe(10962);
  });

  it("a floor is the top of the table's zero row", () => {
    expect(lookupCa2EZTax(DEPENDENT_INCOME_FLOOR.single, "single", 0)).toBe(0);
    expect(lookupCa2EZTax(DEPENDENT_INCOME_FLOOR.single + 1, "single", 0)).toBeGreaterThan(0);
    expect(
      lookupCa2EZTax(DEPENDENT_INCOME_FLOOR.head_of_household + 1, "head_of_household", 0),
    ).toBeGreaterThan(0);
  });
});

const renter = (overrides: Partial<RentersCreditInputs> = {}): RentersCreditInputs => ({
  status: "single",
  fullYearResident: true,
  line16: 40000,
  claimable: false,
  record: { paidRentHalfYear: true, exemptPropertyHalfYear: false, homeownersExemption: "none" },
  ...overrides,
});

describe("line 19, the Renter's Credit Qualification Record", () => {
  it("question 11: $60 single, $120 joint, head of household or qualifying surviving spouse", () => {
    expect(rentersCredit(renter())).toBe(60);
    expect(rentersCredit(renter({ status: "married_filing_jointly" }))).toBe(120);
    expect(rentersCredit(renter({ status: "head_of_household" }))).toBe(120);
    expect(rentersCredit(renter({ status: "qualifying_surviving_spouse" }))).toBe(120);
  });

  it("question 2: the income limit is inclusive", () => {
    expect(rentersCredit(renter({ line16: 53994 }))).toBe(60);
    expect(rentersCredit(renter({ line16: 53995 }))).toBe("none");
    expect(rentersCredit(renter({ status: "married_filing_jointly", line16: 107988 }))).toBe(120);
    expect(rentersCredit(renter({ status: "head_of_household", line16: 107989 }))).toBe("none");
  });

  it("questions 1, 3, 5 and 6 stop the credit", () => {
    expect(rentersCredit(renter({ fullYearResident: false }))).toBe("none");
    expect(rentersCredit(renter({ record: { paidRentHalfYear: false } }))).toBe("none");
    const livedWith = { paidRentHalfYear: true, livedWithClaimerHalfYear: true };
    expect(rentersCredit(renter({ claimable: true, record: livedWith }))).toBe("none");
    expect(
      rentersCredit(renter({ record: { paidRentHalfYear: true, exemptPropertyHalfYear: true } })),
    ).toBe("none");
  });

  it("a dependent who lived apart from the person who can claim them still qualifies", () => {
    const record = {
      paidRentHalfYear: true,
      livedWithClaimerHalfYear: false,
      exemptPropertyHalfYear: false,
      homeownersExemption: "none" as const,
    };
    expect(rentersCredit(renter({ claimable: true, record }))).toBe(60);
  });

  it("questions 7 to 10: the homeowner's property tax exemption", () => {
    const record = (homeownersExemption: "taxpayer" | "spouse" | "both", separate?: boolean) => ({
      paidRentHalfYear: true,
      exemptPropertyHalfYear: false,
      homeownersExemption,
      separateResidencesAllYear: separate,
    });
    expect(rentersCredit(renter({ record: record("taxpayer") }))).toBe("none");
    const joint = { status: "married_filing_jointly" as const };
    expect(rentersCredit(renter({ ...joint, record: record("both") }))).toBe("none");
    expect(rentersCredit(renter({ ...joint, record: record("spouse", true) }))).toBe(60);
    expect(rentersCredit(renter({ ...joint, record: record("taxpayer", false) }))).toBe("none");
    expect(rentersCredit(renter({ ...joint, record: record("spouse") }))).toBe("waiting");
  });

  it("waits for the record, and is complete when its answers reach question 11", () => {
    expect(rentersCredit(renter({ record: undefined }))).toBe("waiting");
    expect(rentersCredit(renter({ record: { paidRentHalfYear: true } }))).toBe("waiting");
    expect(rentersRecordComplete(undefined, false, false)).toBe(false);
    expect(rentersRecordComplete({ paidRentHalfYear: false }, false, false)).toBe(true);
    expect(rentersRecordComplete({ paidRentHalfYear: true }, false, false)).toBe(false);
    expect(
      rentersRecordComplete(
        { paidRentHalfYear: true, livedWithClaimerHalfYear: true },
        false,
        true,
      ),
    ).toBe(true);
    expect(
      rentersRecordComplete(
        { paidRentHalfYear: true, exemptPropertyHalfYear: false, homeownersExemption: "spouse" },
        true,
        false,
      ),
    ).toBe(false);
  });

  it("never gives more than $120", () => {
    for (const status of ["single", "married_filing_jointly", "head_of_household"] as const) {
      const credit = rentersCredit(renter({ status }));
      expect(typeof credit === "number" && credit <= 120).toBe(true);
    }
  });
});

const zero = {
  line21Tax: 0,
  line25Payments: 0,
  line26UseTax: 0,
  line27Penalty: 0,
  line34Contributions: 0,
};

describe("lines 28 to 36 (the face, Side 3; line-35::b01, line-36::b01)", () => {
  it("a refund: the adelorna amounts", () => {
    expect(
      balances({
        line21Tax: 175,
        line25Payments: 1750,
        line26UseTax: 14,
        line27Penalty: 0,
        line34Contributions: 215,
      }),
    ).toEqual({
      line28: 1736,
      line29: undefined,
      line30: 1736,
      line31: undefined,
      line32: 1561,
      line33: undefined,
      line35: undefined,
      line36: 1346,
    });
  });

  it("tax due: line 33 and line 35 add the contributions", () => {
    const result = balances({
      ...zero,
      line21Tax: 900,
      line25Payments: 600,
      line34Contributions: 25,
    });
    expect(result.line33).toBe(300);
    expect(result.line35).toBe(325);
    expect(result.line36).toBeUndefined();
  });

  it("use tax above the payments: line 29, and line 35 adds it to the tax due", () => {
    const result = balances({ ...zero, line21Tax: 50, line25Payments: 20, line26UseTax: 30 });
    expect(result.line28).toBeUndefined();
    expect(result.line29).toBe(10);
    expect(result.line33).toBe(50);
    expect(result.line35).toBe(60);
  });

  it("a penalty above the payments balance: line 31", () => {
    const result = balances({ ...zero, line25Payments: 500, line27Penalty: 800 });
    expect(result.line30).toBeUndefined();
    expect(result.line31).toBe(300);
    expect(result.line35).toBe(300);
  });

  it("contributions above the overpayment: line 35 is the difference and line 36 is 0", () => {
    const result = balances({
      ...zero,
      line21Tax: 100,
      line25Payments: 150,
      line34Contributions: 80,
    });
    expect(result.line32).toBe(50);
    expect(result.line35).toBe(30);
    expect(result.line36).toBe(0);
  });

  it("nothing owed and nothing overpaid: line 36 is 0, no amount due", () => {
    const result = balances({ ...zero, line21Tax: 400, line25Payments: 400 });
    expect(result.line32).toBeUndefined();
    expect(result.line33).toBeUndefined();
    expect(result.line35).toBeUndefined();
    expect(result.line36).toBe(0);
  });

  it("the refund and the amount owed never both hold an amount", () => {
    for (const [tax, payments, contributions] of [
      [0, 100, 0],
      [100, 0, 10],
      [50, 60, 20],
      [60, 50, 5],
    ]) {
      const result = balances({
        ...zero,
        line21Tax: tax!,
        line25Payments: payments!,
        line34Contributions: contributions!,
      });
      expect((result.line35 ?? 0) > 0 && (result.line36 ?? 0) > 0).toBe(false);
    }
  });
});

describe("lines 37 and 38, the refund's deposit", () => {
  it("the first account takes all of it with no amount", () => {
    expect(depositAmounts(1346, undefined, false)).toEqual({ line37: 1346, line38: undefined });
  });

  it("the second account takes the rest", () => {
    expect(depositAmounts(1346, 500, true)).toEqual({ line37: 500, line38: 846 });
  });

  it("the first account's amount is capped at the refund, leaving nothing for the second", () => {
    expect(depositAmounts(300, 500, true)).toEqual({ line37: 300, line38: undefined });
  });
});
