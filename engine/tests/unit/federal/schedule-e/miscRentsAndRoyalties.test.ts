/*
 * Form 1099-MISC box 1 (rents) and box 2 (royalties): Schedule E line 3 and line 4
 * (irs-1040se-inst-2025::sec::line-3::b01, ::line-4::b01), or Schedule C for a
 * business. The property fact states the line; the form names the property.
 */

import { describe, expect, it } from "vitest";
import {
  makeMiscIncomeFactKey,
  makeRentalFactKey,
  type MiscIncomeFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import { resolveSchedule1Info } from "../../../../src/federal/schedule-1/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../../src/federal/schedule-e/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const MISC_KEY = makeMiscIncomeFactKey("oil-co");
const PROPERTY_KEY = makeRentalFactKey("lease");

const misc = (change: Partial<MiscIncomeFactValue>): MiscIncomeFactValue => ({
  payerName: "Oil Co",
  box2: 5000,
  ...change,
});

const royalty: RentalFactValue = {
  propertyType: "royalties",
  royaltyActivity: "portfolio",
  royaltiesReceived: 5000,
};

function inputsWith(form: MiscIncomeFactValue, property?: RentalFactValue) {
  return makeResolverInputs({
    facts: [
      { key: MISC_KEY, category: "other", value: form },
      ...(property ? [{ key: PROPERTY_KEY, category: "rental", value: property }] : []),
      { key: "rental.payments_require_1099", category: "rental", value: false },
    ],
    decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
  });
}

describe("a Form 1099-MISC with royalties and no property", () => {
  it("leaves Schedule E open and asks which property it belongs to", () => {
    const info = resolveScheduleEInfo(inputsWith(misc({})));
    expect(info.mustFile?.["schedule-e"]?.value).toBeUndefined();
    expect(info.missingInputs?.["schedule-e"]).toContain(MISC_KEY);
  });

  it("asks nothing when it names a business (Schedule C gross receipts)", () => {
    const info = resolveScheduleEInfo(inputsWith(misc({ businessId: "shop" })));
    expect(info.mustFile?.["schedule-e"]?.value).toBe(false);
    expect(info.missingInputs?.["schedule-e"]).not.toContain(MISC_KEY);
  });
});

describe("a Form 1099-MISC that names a royalty property", () => {
  it("files Schedule E with the property's line 4, counted once", () => {
    const info = resolveScheduleEInfo(inputsWith(misc({ rentalPropertyId: "lease" }), royalty));
    expect(info.mustFile?.["schedule-e"]?.value).toBe(true);
    expect(info.missingInputs?.["schedule-e"]).toEqual([]);
    expect(info.rentalProperties?.map((property) => property.value.royaltiesReceived)).toEqual([
      5000,
    ]);
  });

  it("asks for the property's royalties when the fact does not state them", () => {
    const info = resolveScheduleEInfo(
      inputsWith(misc({ rentalPropertyId: "lease" }), { ...royalty, royaltiesReceived: undefined }),
    );
    expect(info.missingInputs?.["schedule-e"]).toContain(PROPERTY_KEY);
  });

  it("stays open when the named property has no fact", () => {
    const info = resolveScheduleEInfo(inputsWith(misc({ rentalPropertyId: "other" })));
    expect(info.missingInputs?.["schedule-e"]).toContain(MISC_KEY);
  });
});

describe("a Form 1099-MISC box 1 of personal property rent", () => {
  const equipment = misc({ box1: 1200, box2: undefined, personalPropertyRental: true });

  it("has its place: Schedule E does not ask", () => {
    const info = resolveScheduleEInfo(inputsWith(equipment));
    expect(info.missingInputs?.["schedule-e"]).not.toContain(MISC_KEY);
  });

  it("asks for Schedule 1 line 8l (irs-1040-inst-2025::sec::line-8l::b01)", () => {
    const info = resolveSchedule1Info(inputsWith(equipment));
    expect(info.missingInputs?.["schedule-1"]).toContain("other_income.personal_property_rental");
  });
});
