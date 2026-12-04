/*
 * FTB 3801 line 6, federal modified AGI (ca-3801-inst-2025::sec::part-ii::b02),
 * when the federal return has net passive income and California a passive
 * loss (3801-F3). Federal modified AGI leaves out "any passive activity loss
 * as defined in section 469(d)(1)" (irs-8582-inst-2025::sec::line-6::b01;
 * usc-26-2025::sec::s469::i-3-E): with federal net passive income there is no
 * such loss, so the income stays in.
 */

import { describe, expect, it } from "vitest";
import type { RentalFactValue } from "../../../../../src/facts/index.js";
import type { RentalProperty } from "../../../../../src/federal/schedule-e/filingInfo.js";
import { californiaProperty } from "../../../../../src/state/ca/3801/californiaRentals.js";
import { contextOf, isUnsupportedResult } from "../../../../../src/state/ca/3801/context.js";
import type { Form3801FilingInfo } from "../../../../../src/state/ca/3801/filingInfo.js";

/* Federal line 21 +$20,000; California 10,000 lower... a $30,000 FTB 3885A difference: -$10,000. */
const house: RentalFactValue = {
  propertyType: "single_family",
  address: { street: "1 Elm St", city: "Fresno", state: "CA", zip: "93701" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 40000,
  expenses: { taxes: 2000, mortgageInterest: 6000 },
  depreciation: { priorYearMacrs: 12000, californiaPriorYearDepreciation: 42000 },
  activeParticipation: true,
  allInvestmentAtRisk: true,
};

const property: RentalProperty = {
  factKey: "rental.property.elm",
  column: "a",
  value: house,
  passive: true,
};

function infoWith(form8582Files: boolean, extra: Partial<Form3801FilingInfo> = {}) {
  const outcome = californiaProperty(property, {
    filingStatus: "single",
    statedCarryover: () => 0,
    carryoverKey: () => "ca_passive.prior_year_unallowed_loss.elm",
  });
  if (outcome.kind !== "ready") throw new Error(JSON.stringify(outcome));
  return {
    filingStatus: "single",
    rentalProperties: [property],
    mustFile: { "form-8582": { value: form8582Files } },
    form3801Figures: { activities: [outcome.activity] },
    ...extra,
  } as unknown as Form3801FilingInfo;
}

const form: Record<string, unknown> = {
  "form-1040.line.1z": 135000,
  "schedule-e.0.line.21_income_or_loss_a": 20000,
};

function linesOf(info: Form3801FilingInfo, fields = form) {
  const context = contextOf(fields, info);
  if (context === undefined || isUnsupportedResult(context)) throw new Error("no context");
  return context.lines;
}

describe("FTB 3801 line 6 with federal net passive income (3801-F3)", () => {
  it("adds the federal net passive income when Form 8582 does not file", () => {
    const lines = linesOf(infoWith(false));
    expect(lines.line3).toBe(-10000);
    expect(lines.line6).toBe(155000);
    expect(lines.line9).toBe(0);
  });

  it("takes Form 8582 line 3 when it is income", () => {
    const lines = linesOf(infoWith(true), { ...form, "form-8582.0.line.3_combined": 20000 });
    expect(lines.line6).toBe(155000);
  });

  it("adds nothing when the federal passive amounts are a net loss", () => {
    const lines = linesOf(infoWith(true), { ...form, "form-8582.0.line.3_combined": -4000 });
    expect(lines.line6).toBe(135000);
    expect(lines.line9).toBe(7500);
  });

  it("waits while Form 8582 line 3 is blank", () => {
    const lines = linesOf(infoWith(true));
    expect(lines.line6).toBeUndefined();
  });
});
