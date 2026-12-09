/*
 * Law audit findings of Form 6252 (docs/law-audit/forms/6252.md).
 */

import { describe, expect, it } from "vitest";
import type { InstallmentSaleFactValue } from "../../../../src/facts/index.js";
import { moneyLine, saleForm } from "../../../../src/federal/6252/sale.js";

const party = {
  name: "Varga Holdings Inc",
  address: "1 Main St, Springfield",
  identifyingNumber: "00-0006252",
  resoldThisYear: false,
};

/* A $300,000 building with a $200,000 basis, sold in 2025 for $30,000 now and the rest later. */
const building: InstallmentSaleFactValue = {
  description: "Office building",
  propertyCode: 4,
  dateAcquired: "2015-03-01",
  dateSold: "2025-06-30",
  use: "business",
  sellingPriceDeterminable: true,
  sellingPrice: 300000,
  costOrOtherBasis: 200000,
  paymentsThisYear: 30000,
  relatedParty: party,
} as InstallmentSaleFactValue;

const line24 = (sale: InstallmentSaleFactValue) => {
  const form = saleForm("installment_sale.building", sale, false);
  return moneyLine(form, 24, form.partII?.line24);
};

describe("6252-F1: depreciable property sold to a related person (section 453(g))", () => {
  it("waits on whether the property is depreciable in the buyer's hands", () => {
    expect(line24(building)).toBeUndefined();
  });

  it("is a gap when the installment method does not apply", () => {
    const sale = {
      ...building,
      relatedParty: {
        ...party,
        depreciableInBuyersHands: true,
        section1239RelatedPerson: true,
        depreciableSaleNoTaxAvoidance: false,
      },
    };
    expect(line24(sale)).toEqual({ reason: expect.stringContaining("453(g)") });
  });

  it("figures the installment method otherwise: 33.33% of the $30,000 payment", () => {
    const notDepreciable = {
      ...building,
      relatedParty: { ...party, depreciableInBuyersHands: false },
    };
    expect(line24(notDepreciable)).toBe(9999);
    const exception = {
      ...building,
      relatedParty: {
        ...party,
        depreciableInBuyersHands: true,
        section1239RelatedPerson: true,
        depreciableSaleNoTaxAvoidance: true,
      },
    };
    expect(line24(exception)).toBe(9999);
    const notRelatedUnder1239 = {
      ...building,
      relatedParty: { ...party, depreciableInBuyersHands: true, section1239RelatedPerson: false },
    };
    expect(line24(notRelatedUnder1239)).toBe(9999);
  });
});

describe("livestock: the section 1231 holding period of Form 4797 (note to 6252)", () => {
  /*
   * Line 26: "For trade or business property held more than 1 year, enter this
   * amount on Form 4797, line 4 ... you have an ordinary gain from the sale of
   * a noncapital asset ... enter this amount on Form 4797, line 10"
   * (irs-6252-form-2025::sec::line-26::b01); cattle and horses are section 1231
   * property only when "held for 24 months or more" (irs-4797-inst-2025::sec::part-i::b01).
   */
  const herd = {
    ...building,
    description: "Breeding cattle",
    dateAcquired: "2024-01-15",
    dateSold: "2025-06-30",
    relatedParty: undefined,
  } as InstallmentSaleFactValue;

  it("holds breeding cattle of 17 months short of section 1231", () => {
    expect(saleForm("installment_sale.herd", herd, false).longTerm).toBe(true);
    const cattle = { ...herd, animal: "cattle_or_horse" } as InstallmentSaleFactValue;
    expect(saleForm("installment_sale.herd", cattle, false).longTerm).toBe(false);
    const sheep = { ...herd, animal: "other_livestock" } as InstallmentSaleFactValue;
    expect(saleForm("installment_sale.herd", sheep, false).longTerm).toBe(true);
  });
});
