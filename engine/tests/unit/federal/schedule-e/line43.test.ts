/*
 * Line 43, the reconciliation for real estate professionals: "the net income or
 * (loss) you reported anywhere on Form 1040 ... from all rental real estate
 * activities in which you materially participated"
 * (irs-1040se-face-2025::sec::face-part-v::b01). A Form 4797 gain on the sale of
 * such a rental is reported on Form 1040 too (law audit schedule-e-F11). Built
 * on alex: a single W-2 filer.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessPropertySaleFactKey,
  makeRentalFactKey,
  type BusinessPropertySaleFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const LINE_43 = "1.line.43_real_estate_professional_reconciliation";

const row = (key: string, value: unknown, category: string): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

/* A rental with $10,000 of net income, in which the professional materially participated. */
const fourplex: RentalFactValue = {
  propertyType: "multi_family",
  address: { street: "40 Oak Ave", city: "Salem", state: "OR", zip: "97301" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 30000,
  expenses: { repairs: 20000 },
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
  tradeOrBusiness: true,
};

/* A lot next to it, held since 2015 and sold for a $50,000 gain (Form 4797 Part I). */
const lotSale: BusinessPropertySaleFactValue = {
  description: "Lot beside 40 Oak Ave",
  kind: "land",
  dateAcquired: "2015-03-01",
  dateSold: "2025-06-01",
  grossSalesPrice: 150000,
  costOrOtherBasis: 100000,
  rentalId: "fourplex",
};

function evaluate(extra: TaxFactRow[], rental: RentalFactValue = fourplex) {
  const result = evaluateScenario({
    filing: { id: "line-43-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      row(makeRentalFactKey("fourplex"), rental, "rental"),
      row("rental.payments_require_1099", false, "rental"),
      row("rental.real_estate_professional", true, "rental"),
      ...extra,
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-e");
  const value = (id: string) => {
    const found = form?.fields.find((each) => each.fieldId === `schedule-e.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, missing: form?.missingInputs ?? [] };
}

describe("line 43 with a Form 4797 sale (schedule-e-F11)", () => {
  it("is the rental's net income with no sale", () => {
    expect(evaluate([]).value(LINE_43)).toBe(10000);
  });

  it("adds the gain on the sale of the rental's property", () => {
    const sale = row(makeBusinessPropertySaleFactKey("lot"), lotSale, "other");
    // Form 4797 line 8: no nonrecaptured section 1231 losses from earlier years.
    const line8 = row("business_property_sale.nonrecaptured_section_1231_losses", 0, "other");
    expect(evaluate([sale, line8]).value(LINE_43)).toBe(60000);
  });

  it("waits while Form 4797 waits on an answer", () => {
    const sale = row(makeBusinessPropertySaleFactKey("lot"), lotSale, "other");
    expect(evaluate([sale]).value(LINE_43)).toBeUndefined();
  });
});

/*
 * A home rented 15 days or more is not a passive activity whatever the owner's
 * participation (irs-8582-inst-2025::sec::activities-that-are-not-passive::b04,
 * item 4). Line 43 takes only the activities "in which you materially
 * participated", so a home counts only when the professional did.
 */
describe("line 43 with a home rental", () => {
  // 300 rental days and 40 personal days: a home. The rents cover the rental part of the repairs.
  const cabin: RentalFactValue = {
    ...fourplex,
    propertyType: "vacation_short_term",
    address: { street: "8 Lake Rd", city: "Bend", state: "OR", zip: "97701" },
    averageCustomerUseDays: 10,
    significantPersonalServices: false,
    fairRentalDays: 300,
    personalUseDays: 40,
    rentsReceived: 20000,
    expenses: { repairs: 3400 },
    priorYearHomeOperatingCarryover: 0,
    priorYearHomeDepreciationCarryover: 0,
  };
  const withCabin = (value: RentalFactValue) =>
    evaluate([row(makeRentalFactKey("cabin"), value, "rental")]);

  it("leaves out a home the professional did not materially participate in", () => {
    const run = withCabin({ ...cabin, materiallyParticipated: false });
    expect(run.value("0.line.21_income_or_loss_b")).toBe(17000);
    expect(run.value(LINE_43)).toBe(10000);
  });

  it("counts a home the professional materially participated in", () => {
    expect(withCabin(cabin).value(LINE_43)).toBe(27000);
  });

  it("asks for the home's participation", () => {
    const run = withCabin({ ...cabin, materiallyParticipated: undefined });
    expect(run.value(LINE_43)).toBeUndefined();
    expect(run.missing).toContain(makeRentalFactKey("cabin"));
  });
});
