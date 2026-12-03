/*
 * The Unrecaptured Section 1250 Gain Worksheet's lines 4 and 12 for an
 * installment sale with payments after May 6, 1997, and before August 24,
 * 1999: "if you chose not to treat all of the gain from payments received
 * after May 6, 1997, and before August 24, 1999, as unrecaptured section 1250
 * gain, use only the amount you chose to treat as unrecaptured section 1250
 * gain for those payments to reduce the total unrecaptured section 1250 gain
 * remaining to be reported" (irs-1040sd-inst-2025::sec::line-4::b02,
 * line-12::b02; 26 CFR 1.453-12(c)).
 */

import { describe, expect, it } from "vitest";
import type { InstallmentSaleFactValue } from "../../../../src/facts/index.js";
import { unrecapturedSection1250 } from "../../../../src/federal/6252/lines.js";
import { form6252Totals } from "../../../../src/federal/6252/totals.js";

/*
 * The finding's example: a June 1997 sale, gross profit percentage 50%,
 * 50,000 of unrecaptured section 1250 gain, 50,000 of gain reported before
 * 2025 of which 20,000 (paid 1997–1999) was not treated as such, and 10,000
 * of gain in 2025.
 */
const sale: InstallmentSaleFactValue = {
  description: "Warehouse",
  propertyCode: 4,
  dateAcquired: "1980-01-01",
  dateSold: "1997-06-15",
  use: "business",
  section1250: true,
  sellingPriceDeterminable: true,
  sellingPrice: 300000,
  costOrOtherBasis: 200000,
  depreciationAllowed: 50000,
  recaptureIncome: 0,
  paymentsThisYear: 20000,
  paymentsPriorYears: 100000,
};

const totalsOf = (value: InstallmentSaleFactValue) =>
  form6252Totals([{ key: "installment_sale.warehouse", value }], false, undefined);

describe("schedule-d-F29: the 1997–1999 transition rule", () => {
  it("reduces the gain left only by the part treated as unrecaptured section 1250 gain", () => {
    const inputs = { line9: 50000, line12: 0, line14: 150000, line19: 0.5, line23: 100000 };
    expect(unrecapturedSection1250({ ...inputs, gainThisYear: 10000 })).toBe(0);
    expect(
      unrecapturedSection1250({ ...inputs, gainThisYear: 10000, gainNotTreatedEarlier: 20000 }),
    ).toBe(10000);
  });

  it("sends 10,000 to worksheet line 4 with the stated answer", () => {
    const totals = totalsOf({ ...sale, gainNotTreatedAsUnrecaptured1997To1999: 20000 });
    expect(totals.worksheetLine4).toEqual({ amounts: [10000], waits: false });
  });

  it("waits for the answer on a sale before August 24, 1999, and the sale is asked again", () => {
    const totals = totalsOf(sale);
    expect(totals.worksheetLine4?.waits).toBe(true);
    expect(totals.forms[0]?.waits).toBeUndefined();
    expect(totals.forms[0]?.asksTransitionAnswer).toBe(true);
  });

  it("does not ask for a sale after August 23, 1999", () => {
    const totals = totalsOf({ ...sale, dateSold: "1999-08-24" });
    expect(totals.forms[0]?.asksTransitionAnswer).toBe(false);
    expect(totals.worksheetLine4?.waits).toBe(false);
  });
});
