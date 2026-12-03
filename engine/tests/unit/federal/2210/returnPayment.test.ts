/*
 * Law audit 2210-F5: the payment made with the 2025 return.
 * - "Any payment made on your balance due return for 2025. Use the date you
 *   filed (or will file) your return or April 15, 2026, whichever is earlier,
 *   as the payment date" (irs-2210-inst-2025::sec::line-11::b01;
 *   usc-26-2025::sec::s6654::b).
 * - "If you file your return and pay the tax due by January 31, 2026, include
 *   on line 11, column (d), the amount of tax you pay with your tax return. In
 *   this case, you won't owe a penalty for the payment due on January 15, 2026"
 *   (table-1-estimated-tax-payments::b02; usc-26-2025::sec::s6654::h).
 */

import { describe, expect, it } from "vitest";
import { dayNumber } from "../../../../src/federal/2210/dates.js";
import { form2210, type Form2210Inputs } from "../../../../src/federal/2210/form.js";
import type { DatedPayment } from "../../../../src/federal/2210/penaltyWorksheet.js";

const paid = (date: string, amount: number): DatedPayment => ({
  day: dayNumber(date) as number,
  amount,
});

/*
 * Line 9 is the 2024 tax, so each required installment is a quarter of it. The
 * first three are paid on time and the fourth not at all. Box B with $0 waived
 * makes the form figure the penalty.
 */
function inputs(priorYearTax: number, tax: number, returnPayment?: DatedPayment): Form2210Inputs {
  const quarter = priorYearTax / 4;
  return {
    partI: {
      taxAfterCredits: tax,
      otherTaxes: 0,
      refundableCredits: 0,
      withholding: 0,
      priorYearTax,
      priorYearAgi: 100000,
      marriedFilingSeparately: false,
    },
    jointReturn2024: false,
    jointReturn2025: false,
    waiver: { request: "part", amount: 0 },
    estimatedPayments: [
      paid("2025-04-15", quarter),
      paid("2025-06-15", quarter),
      paid("2025-09-15", quarter),
    ],
    returnPayment,
  };
}

const line19 = (form: Form2210Inputs) => form2210(form).figured?.line19;
const line11d = (form: Form2210Inputs) => form2210(form).figured?.sectionA.columns[3].line11;

describe("Form 2210: the payment with the return (2210-F5)", () => {
  it("no return payment stated: the $4,000 fourth installment runs to April 15, 2026", () => {
    expect(line19(inputs(16000, 20000))).toBe(69);
  });

  it("filed and paid on January 30, 2026: column (d) takes the payment and owes no penalty", () => {
    const form = inputs(16000, 20000, paid("2026-01-30", 8000));
    expect(form2210(form).figured).toBeUndefined();
  });

  it("filed and paid on February 15, 2026: the $10,000 underpayment stops on that day", () => {
    const form = inputs(40000, 50000, paid("2026-02-15", 10000));
    expect(line11d(form)).toBe(0);
    expect(line19(inputs(40000, 50000))).toBe(173);
    expect(line19(form)).toBe(59);
  });

  it("filed by January 31 with an earlier column still underpaid: that column stops on the day paid", () => {
    const form = inputs(16000, 20000, paid("2026-01-30", 8000));
    const late = { ...form, estimatedPayments: form.estimatedPayments.slice(0, 2) };
    // Column (c) $4,000 from September 15, 2025 to January 30, 2026: 137 days at 7%.
    expect(line11d(late)).toBe(8000);
    expect(line19(late)).toBe(105);
  });
});
