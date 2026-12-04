/*
 * Form 8615 Who Must File condition 1 on a whole return: unearned income of
 * any kind over $2,700 (irs-8615-inst-2025::sec::who-must-file::b01,
 * ::unearned-income::b01), found from line 1 on the settled return (law audit
 * 8615-F1); and the itemized part connected with dividends and gains (8615-F20).
 */

import { describe, expect, it } from "vitest";
import {
  CHILD_UNEARNED_INCOME_KEYS as KEYS,
  makeDividendFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeTradeFactKey,
  type RetirementDistributionFactValue,
} from "../../../../src/facts/index.js";
import { taxByAmount } from "../../../../src/worksheets/qdcg.js";
import { evaluate, LINE, LINE_16, parentWith } from "./evaluate.js";

const PENSION = makeRetirementDistributionFactKey("orchard-plan", "death-benefit");
/* A beneficiary's 1099-R (code 4): $12,000 taxable, all unearned income. */
const pension: RetirementDistributionFactValue = {
  payerName: "Orchard Growers Pension Plan",
  box1: 12_000,
  box2a: 12_000,
  box7: "4",
  box7IraSepSimple: false,
};

/* Nynaeve with no 1099-INT or 1099-DIV: wages $20,000 and the 1099-R. */
const pensionOnly = {
  [makeInterestFactKey("inland-empire-savings")]: undefined,
  [makeDividendFactKey("palouse-balanced")]: undefined,
  [PENSION]: pension,
};
const CATEGORIES = { [PENSION]: "retirement" };

/* Parents filing jointly with $450,000 of ordinary taxable income (the 32% bracket), no other child. */
const PARENTS_32 = parentWith({
  taxableIncome: 450_000,
  tax: taxByAmount(450_000, "married_filing_jointly", 2025),
  qualifiedDividends: 0,
  netCapitalGain: 0,
  otherChildren: [],
});

describe("Form 8615 files on line 1 (8615-F1)", () => {
  it("a 17-year-old's 1099-R files the form and asks for the parent's return", () => {
    const run = evaluate({ ...pensionOnly, [KEYS.parentReturn]: undefined }, {}, CATEGORIES);
    expect(run.files("form-8615")).toBe(true);
    expect(run.pending.pendingFacts).toContain(KEYS.parentReturn);
    expect(run.value(LINE_16)).toBeUndefined();
  });

  it("with the parent's return, line 18 is the tax at the parent's rate", () => {
    /*
     * Line 1 = 32,000 − 20,000 = 12,000; line 3 = 9,300; line 4 = 32,000 −
     * 15,750 = 16,250; line 5 = 9,300. Line 11 = 32% × 9,300 = 2,976; line 15 =
     * tax on 6,950 = 698; line 16 = 3,674 beats line 17 (tax on 16,250, 1,715).
     */
    const run = evaluate({ ...pensionOnly, ...PARENTS_32 }, {}, CATEGORIES);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(12_000);
    expect(run.value(LINE("5_net_unearned_income"))).toBe(9_300);
    expect(run.value(LINE("13_child_share_parent_rate_tax"))).toBe(2_976);
    expect(run.value(LINE("15_tax_on_line_14"))).toBe(698);
    expect(run.value(LINE("17_tax_on_line_4"))).toBe(1_715);
    expect(run.value(LINE("18_child_tax"))).toBe(3_674);
    expect(run.value(LINE_16)).toBe(3_674);
  });

  it("line 1 of $2,700 or less does not file it", () => {
    const small = { ...pension, box1: 2_700, box2a: 2_700 };
    const noParent = { [KEYS.parentReturn]: undefined };
    const run = evaluate({ ...pensionOnly, [PENSION]: small, ...noParent }, {}, CATEGORIES);
    expect(run.files("form-8615")).toBe(false);
  });

  it("a 20-year-old with only stock sales is asked the support and student questions", () => {
    const run = evaluate({
      "identity.dob": "05/02/2005",
      [KEYS.parentReturn]: undefined,
      [makeInterestFactKey("inland-empire-savings")]: undefined,
      [makeDividendFactKey("palouse-balanced")]: undefined,
      [makeTradeFactKey("palouse-brokerage", "t1")]: {
        tradeId: "t1",
        description: "100 sh PALOUSE FUND",
        dateAcquired: "03/01/20",
        dateSold: "06/02/25",
        proceeds: 20_000,
        costBasis: 8_000,
      },
    });
    expect(run.files("form-8615")).toBe(true);
    expect(run.pending.pendingFacts).toEqual(
      expect.arrayContaining([KEYS.earnedIncomeOverHalfOfSupport, KEYS.fullTimeStudent]),
    );
  });

  it("an adult with the same 1099-R gets no Form 8615 and no question", () => {
    const run = evaluate(
      {
        ...pensionOnly,
        "identity.dob": "06/14/1990",
        [KEYS.parentAlive]: undefined,
        [KEYS.parentReturn]: undefined,
        [KEYS.claimableAsDependent]: undefined,
      },
      {},
      CATEGORIES,
    );
    expect(run.files("form-8615")).toBe(false);
    expect(
      run.pending.pendingFacts.filter((key) => key.startsWith("child_unearned_income.")),
    ).toEqual([]);
  });
});

describe("Form 8615 directly connected deductions (8615-F20)", () => {
  const ITEMIZED = { "decisions.itemize_vs_standard": "itemized" };
  /* Interest only on the documents: qualified dividends can still come from a K-1. */
  const interestOnly = { [makeDividendFactKey("palouse-balanced")]: undefined };

  it("connected deductions above 0 ask for the part connected with dividends and gains", () => {
    const run = evaluate({ ...interestOnly, [KEYS.itemizedForUnearnedIncome]: 4_000 }, ITEMIZED);
    expect(run.pending.pendingFacts).toContain(KEYS.itemizedForDividendsAndGains);
  });

  it("with no connected deductions the part is 0 and is not asked", () => {
    const run = evaluate({ ...interestOnly, [KEYS.itemizedForUnearnedIncome]: 0 }, ITEMIZED);
    expect(run.pending.pendingFacts).not.toContain(KEYS.itemizedForDividendsAndGains);
  });
});
