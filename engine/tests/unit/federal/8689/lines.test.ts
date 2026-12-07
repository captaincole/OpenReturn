/*
 * Form 8689's arithmetic: the published example (Pub. 570 (2007), chapter 5,
 * Gerald and Lily Smith; its lines mapped to the 2025 form) and limit tests
 * that need no source.
 */

import { describe, expect, it } from "vitest";
import type { UsviIncomeAllocationFactValue } from "../../../../src/facts/index.js";
import {
  deductionShare,
  hasUsviIncome,
  line29,
  line30,
  line33,
  line35Thousandths,
  line36,
  listedText,
  partILines,
  partIVLines,
  partIVPayments,
  ratioBoxes,
  usviCredit,
} from "../../../../src/federal/8689/lines.js";

const answers = (value: Partial<UsviIncomeAllocationFactValue>): UsviIncomeAllocationFactValue => ({
  bonaFideResidentAllYear: false,
  paysBalanceWithReturn: true,
  ...value,
});

describe("Pub. 570 (2007), chapter 5: Gerald and Lily Smith", () => {
  const smiths = answers({
    taxableInterest: 500,
    rentalAndPassThrough: 6200,
    estimatedTaxPayments: 400,
  });

  it("Part I: interest on line 2, net rent on line 11, $6,700 on line 16", () => {
    const partI = partILines(smiths);
    expect(partI.line2).toBe(500);
    expect(partI.line11).toBe(6200);
    expect(partI.line16).toBe(6700);
  });

  it("Part II: no adjustments, USVI AGI $6,700", () => {
    expect(line29([], undefined, undefined)).toBeUndefined();
    expect(line30(6700, undefined)).toBe(6700);
  });

  it("Part III: 6,700 / 54,901 = .122, and 4,831 x .122 = $589", () => {
    const ratio = line35Thousandths(6700, 54901);
    expect(ratio).toBe(122);
    expect(ratioBoxes(122)).toEqual({ whole: "", decimal: "122" });
    expect(line33(4831, 0)).toBe(4831);
    expect(line36(4831, 122)).toBe(589);
  });

  it("Part IV: $400 paid, $189 owed and paid, a credit of $589", () => {
    const lines = partIVLines(smiths, 589);
    expect(lines.line38).toBe(400);
    expect(lines.line40).toBe(400);
    expect(lines.line41).toBe(400);
    expect(lines.line42).toBeUndefined();
    expect(lines.line45).toBe(189);
    expect(lines.line46).toBe(189);
    expect(usviCredit(lines)).toBe(589);
  });
});

describe("Part I", () => {
  it("rounds each line and adds the rounded lines; a loss counts", () => {
    const partI = partILines(answers({ wages: 1000.5, business: -400.4, otherIncome: [] }));
    expect(partI.line1).toBe(1001);
    expect(partI.line6).toBe(-400);
    expect(partI.line15).toBeUndefined();
    expect(partI.line16).toBe(601);
  });

  it("line 15 adds every kind with cents and lists the kinds", () => {
    const other = [
      { description: "Prize", amount: 100.3 },
      { description: "Jury fee", amount: 50.3 },
    ];
    expect(partILines(answers({ otherIncome: other })).line15).toBe(151);
    expect(listedText(other)).toBe("Prize; Jury fee");
    expect(listedText([])).toBeUndefined();
  });

  it("no USVI income: nothing to allocate", () => {
    expect(hasUsviIncome(partILines(answers({})))).toBe(false);
    expect(hasUsviIncome(partILines(answers({ wages: 0, taxableInterest: 0 })))).toBe(false);
    expect(hasUsviIncome(partILines(answers({ capitalGain: -10 })))).toBe(true);
  });
});

describe("Part II shares", () => {
  it("a share is the deduction times the USVI part over the whole", () => {
    expect(deductionShare(1696, 15000, 24000)).toBe(1060);
    expect(deductionShare(5000, 30793, 90468)).toBe(1702);
  });

  it("never more than the whole deduction", () => {
    expect(deductionShare(1000, 30000, 20000)).toBe(1000);
  });

  it("no USVI part: 0; no deduction: blank; no whole: no rule", () => {
    expect(deductionShare(1000, undefined, 20000)).toBe(0);
    expect(deductionShare(1000, 0, 20000)).toBe(0);
    expect(deductionShare(undefined, 500, 20000)).toBeUndefined();
    expect(deductionShare(1000, 500, 0)).toBe("no rule");
  });

  it("line 29 adds the lines and the listed deductions; line 30 subtracts it", () => {
    const listed = [{ description: "Jury duty pay", amount: 200.4 }];
    expect(line29([100, undefined, 50], 25, listed)).toBe(375);
    expect(line30(35000, 2912)).toBe(32088);
    expect(line30(-500, 100)).toBe(-600);
  });
});

describe("Part III limits", () => {
  it("line 35 is never more than 1.000", () => {
    expect(line35Thousandths(60000, 50000)).toBe(1000);
    expect(ratioBoxes(1000)).toEqual({ whole: "1", decimal: "000" });
  });

  it("rounds the ratio to 3 places, the half up", () => {
    expect(line35Thousandths(1235, 10000)).toBe(124);
    expect(line35Thousandths(1234, 10000)).toBe(123);
    expect(ratioBoxes(5)).toEqual({ whole: "", decimal: "005" });
  });

  it("USVI AGI of 0 or less allocates nothing; a worldwide AGI of 0 or less has no rule", () => {
    expect(line35Thousandths(0, 50000)).toBe(0);
    expect(line35Thousandths(-100, 50000)).toBe(0);
    expect(line35Thousandths(100, 0)).toBe("no rule");
  });

  it("line 33 is not below 0", () => {
    expect(line33(1000, 1500)).toBe(0);
    expect(line33(13469, 3391)).toBe(10078);
  });

  it("line 36 multiplies by the printed decimal and rounds to the dollar", () => {
    expect(line36(10078, 360)).toBe(3628);
    expect(line36(1001, 500)).toBe(501);
  });
});

describe("Part IV", () => {
  const paid = answers({
    incomeTaxWithheld: 1900,
    estimatedTaxPayments: 1000,
    extensionPayment: 400,
  });

  it("lines 37 to 40 add the payments; line 41 is the smaller of 36 and 40", () => {
    const lines = partIVLines(paid, 3628);
    expect(lines.line40).toBe(3300);
    expect(lines.line41).toBe(3300);
    expect(lines.line45).toBe(328);
    expect(lines.line46).toBe(328);
    expect(usviCredit(lines)).toBe(3628);
  });

  it("an overpayment: line 42, all refunded unless an amount goes to 2026", () => {
    const refunded = partIVLines(paid, 3000);
    expect(refunded.line41).toBe(3000);
    expect(refunded.line42).toBe(300);
    expect(refunded.line43).toBe(300);
    expect(refunded.line44).toBeUndefined();
    expect(refunded.line45).toBeUndefined();
    expect(refunded.line46).toBeUndefined();
    expect(usviCredit(refunded)).toBe(3000);
    const applied = partIVLines({ ...paid, overpaymentAppliedTo2026: 120 }, 3000);
    expect(applied.line43).toBe(180);
    expect(applied.line44).toBe(120);
    const capped = partIVLines({ ...paid, overpaymentAppliedTo2026: 900 }, 3000);
    expect(capped.line43).toBe(0);
    expect(capped.line44).toBe(300);
  });

  it("line 40 equal to line 36: neither line 42 nor line 45", () => {
    const lines = partIVLines(paid, 3300);
    expect(lines.line42).toBeUndefined();
    expect(lines.line45).toBeUndefined();
    expect(usviCredit(lines)).toBe(3300);
  });

  it("line 46: only what is paid with the return, at most line 45", () => {
    const notPaying = partIVLines({ ...paid, paysBalanceWithReturn: false }, 3628);
    expect(notPaying.line45).toBe(328);
    expect(notPaying.line46).toBeUndefined();
    expect(usviCredit(notPaying)).toBe(3300);
    expect(partIVLines({ ...paid, paymentWithReturn: 100 }, 3628).line46).toBe(100);
    expect(partIVLines({ ...paid, paymentWithReturn: 5000 }, 3628).line46).toBe(328);
  });

  it("no payments: line 40 and line 41 are 0, and the credit is only what is paid with the return", () => {
    const lines = partIVLines(answers({}), 500);
    expect(lines.line40).toBe(0);
    expect(lines.line41).toBe(0);
    expect(lines.line45).toBe(500);
    expect(usviCredit(lines)).toBe(500);
  });

  it("the credit is never more than the tax allocated", () => {
    for (const allocated of [0, 1, 1500, 3300, 9000]) {
      expect(usviCredit(partIVLines(paid, allocated))).toBeLessThanOrEqual(allocated);
    }
  });

  it("partIVPayments rounds lines 37 to 39 individually before summing line 40", () => {
    const payments = partIVPayments(
      answers({
        incomeTaxWithheld: 100.4,
        estimatedTaxPayments: 200.4,
        extensionPayment: 50.4,
      }),
    );
    expect(payments).toEqual({ line37: 100, line38: 200, line39: 50, line40: 350 });
  });
});
