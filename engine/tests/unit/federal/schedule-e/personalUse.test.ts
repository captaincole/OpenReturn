/*
 * A dwelling unit with personal-use days (section 280A; irs-1040se-inst-2025::sec::line-2::b02,
 * b03; Pub. 527 chapter 5 and Worksheet 5-1). Built on alex: a single W-2 filer
 * who takes the standard deduction.
 */

import { describe, expect, it } from "vitest";
import { makeRentalFactKey, type RentalFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { dwellingUseOf, rentalShare } from "../../../../src/federal/rentals/dwellingUse.js";
import { isPassiveActivity } from "../../../../src/federal/rentals/passive.js";
import { netIncomeOrLoss } from "../../../../src/federal/schedule-e/lines.js";
import { resolveScheduleEInfo } from "../../../../src/federal/schedule-e/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const ADDRESS = { street: "9 Shore Rd", city: "Bend", state: "OR", zip: "97701" };

const cabin = (change: Partial<RentalFactValue>): RentalFactValue => ({
  propertyType: "vacation_short_term",
  address: ADDRESS,
  averageCustomerUseDays: 10,
  significantPersonalServices: false,
  allInvestmentAtRisk: true,
  activeParticipation: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
  ...change,
});

const row = (key: string, value: unknown, category = "rental"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

const RETURN_ANSWERS = [
  row("rental.payments_require_1099", false),
  row("rental.real_estate_professional", false),
];

type Result = { value?: unknown; unsupported?: boolean } | undefined;
type Field = (formId: string, id: string) => unknown;

function resultsWith(properties: RentalFactValue[], itemize: string) {
  const result = evaluateScenario({
    filing: { id: "personal-use-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      ...RETURN_ANSWERS,
      ...properties.map((value, index) => row(makeRentalFactKey(`unit${index + 1}`), value)),
    ],
    decisions: [
      ...base.decisions,
      { ...base.decisions[0]!, decisionKey: "decisions.itemize_vs_standard", decision: itemize },
    ],
    authEmail: null,
  });
  return (formId: string, id: string): Result =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)
      ?.result as Result;
}

/* A field's value on the evaluated return. */
function evaluateWith(properties: RentalFactValue[], itemize = "standard"): Field {
  const results = resultsWith(properties, itemize);
  return (formId, id) => results(formId, id)?.value;
}

describe("a unit with personal use, not used as a home (irs-1040se-inst-2025::sec::line-2::b03)", () => {
  // The audit's example: 63 rental days and 7 personal days, so 90% of the expenses are rental.
  const shared = cabin({
    fairRentalDays: 63,
    personalUseDays: 7,
    rentsReceived: 10000,
    expenses: { repairs: 4000, advertising: 200 },
  });

  it("deducts the rental part of each expense; advertising is a direct rental expense", () => {
    const field = evaluateWith([shared]);
    expect(field("schedule-e", "0.line.14_repairs_a")).toBe(3600);
    expect(field("schedule-e", "0.line.5_advertising_a")).toBe(200);
    expect(field("schedule-e", "0.line.20_total_expenses_a")).toBe(3800);
    expect(field("schedule-e", "0.line.21_income_or_loss_a")).toBe(6200);
  });

  it("carries the net to line 26 and Schedule 1 line 5", () => {
    const field = evaluateWith([shared]);
    expect(field("schedule-e", "0.line.26_total_income_or_loss")).toBe(6200);
    expect(field("schedule-1", "0.line.5")).toBe(6200);
  });

  it("is still a passive activity", () => {
    expect(isPassiveActivity(shared, false)).toBe(true);
  });
});

describe("a unit used as a home and rented 15 days or more (Pub. 527 Worksheet 5-1)", () => {
  // 100 rental days and 30 personal days: a home (30 > 14 and > 10). Rental part 100/130.
  const home = (change: Partial<RentalFactValue> = {}) =>
    cabin({
      fairRentalDays: 100,
      personalUseDays: 30,
      rentsReceived: 5000,
      expenses: {
        advertising: 300,
        mortgageInterest: 6500,
        taxes: 1300,
        insurance: 1300,
        utilities: 2600,
        depreciationOrDepletion: 3900,
      },
      priorYearHomeOperatingCarryover: 0,
      priorYearHomeDepreciationCarryover: 0,
      ...change,
    });

  it("limits the rental expenses to the rents, in the worksheet's order", () => {
    const field = evaluateWith([home()]);
    // Line 2e: advertising $300; line 3: $4,700 left for line 4e ($9,000), filled in line order.
    expect(field("schedule-e", "0.line.5_advertising_a")).toBe(300);
    expect(field("schedule-e", "0.line.9_insurance_a")).toBe(1000);
    expect(field("schedule-e", "0.line.12_mortgage_interest_a")).toBe(3700);
    expect(field("schedule-e", "0.line.16_taxes_a")).toBe(0);
    expect(field("schedule-e", "0.line.17_utilities_a")).toBe(0);
    expect(field("schedule-e", "0.line.18_depreciation_or_depletion_a")).toBe(0);
    expect(field("schedule-e", "0.line.20_total_expenses_a")).toBe(5000);
    expect(field("schedule-e", "0.line.21_income_or_loss_a")).toBe(0);
    expect(field("schedule-1", "0.line.5")).toBe(0);
  });

  it("deducts every rental part, and last year's carryover, when the rents cover them", () => {
    const field = evaluateWith([
      home({ rentsReceived: 20000, priorYearHomeOperatingCarryover: 500 }),
    ]);
    expect(field("schedule-e", "0.line.19_other_a")).toBe(500);
    expect(field("schedule-e", "0.line.19_other_description")).toContain("280A");
    // $300 + $5,000 + $1,000 + $1,000 + $2,000 + $3,000 + $500.
    expect(field("schedule-e", "0.line.20_total_expenses_a")).toBe(12800);
    expect(field("schedule-e", "0.line.21_income_or_loss_a")).toBe(7200);
  });

  it("is not a passive activity (irs-8582-inst-2025::sec::activities-that-are-not-passive::b04, item 4)", () => {
    expect(isPassiveActivity(home(), false)).toBe(false);
  });

  it("waits on the deduction choice when the limit binds and the home has interest or taxes", () => {
    const value = home();
    const inputs = makeResolverInputs({
      facts: [{ key: makeRentalFactKey("cabin"), category: "rental", value }, ...RETURN_ANSWERS],
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    });
    expect(resolveScheduleEInfo(inputs).missingInputs?.["schedule-e"]).toContain(
      "decisions.itemize_vs_standard",
    );
    expect(netIncomeOrLoss(value)).toBeUndefined();
  });

  it("asks for last year's carryovers of a home", () => {
    const value = home({
      priorYearHomeOperatingCarryover: undefined,
      priorYearHomeDepreciationCarryover: undefined,
    });
    const key = makeRentalFactKey("cabin");
    const inputs = makeResolverInputs({
      facts: [{ key, category: "rental", value }, ...RETURN_ANSWERS],
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    });
    expect(resolveScheduleEInfo(inputs).missingInputs?.["schedule-e"]).toContain(key);
  });

  it("is a gap when the return itemizes (Worksheet 5-1 lines 2a and 2b)", () => {
    const results = resultsWith([home()], "itemized");
    expect(results("schedule-e", "0.line.21_income_or_loss_a")?.unsupported).toBe(true);
    expect(results("schedule-e", "0.line.12_mortgage_interest_a")?.unsupported).toBe(true);
  });
});

describe("a home rented fewer than 15 days (section 280A(g); irs-1040se-inst-2025::sec::line-2::b02)", () => {
  const regular = cabin({
    propertyType: "single_family",
    fairRentalDays: 365,
    personalUseDays: 0,
    rentsReceived: 20000,
    expenses: { repairs: 5000 },
  });
  const residence = cabin({
    propertyType: "single_family",
    address: { ...ADDRESS, street: "1 Home Ln" },
    fairRentalDays: 10,
    personalUseDays: 355,
    rentsReceived: 3000,
  });

  it("leaves the home off Schedule E and totals the other property", () => {
    const field = evaluateWith([regular, residence]);
    expect(field("schedule-e", "0.line.1a_address_b")).toBeUndefined();
    expect(field("schedule-e", "0.line.23a_total_rents")).toBe(20000);
    expect(field("schedule-e", "0.line.26_total_income_or_loss")).toBe(15000);
    expect(field("schedule-1", "0.line.5")).toBe(15000);
  });

  it("files no Schedule E for the home alone", () => {
    const inputs = makeResolverInputs({
      facts: [
        { key: makeRentalFactKey("home"), category: "rental", value: residence },
        ...RETURN_ANSWERS,
      ],
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    });
    expect(resolveScheduleEInfo(inputs).mustFile?.["schedule-e"]?.value).toBe(false);
  });
});

/*
 * A day rented at a fair rental on which the owner also used the unit is a day
 * of rental use for dividing the expenses, and a day of personal use for the
 * home test (irs-pub-527-2025::sec::dividing-expenses::b02, ::b04). Days used as
 * a main home before or after renting are personal use for dividing the
 * expenses, not for the home test (::dwelling-unit-used-as-a-home::b05).
 */
describe("the third day count (section 280A)", () => {
  // Pub. 527's cottage: 85 days rented, 2 of them also used by the owner, and 14 other days of personal use.
  const cottage = cabin({ fairRentalDays: 85, personalUseDays: 14, personalUseOnRentalDays: 2 });

  it("counts a rented day the owner also used as personal use for the home test", () => {
    expect(dwellingUseOf(cottage)).toBe("home");
    expect(dwellingUseOf({ ...cottage, personalUseOnRentalDays: 0 })).toBe("personal_use");
  });

  it("counts it as a rental day when dividing the expenses", () => {
    expect(rentalShare(cottage)).toBeCloseTo(85 / 99, 10);
  });

  it("leaves days as a main home out of the home test, not out of the division", () => {
    const moved = cabin({ fairRentalDays: 200, personalUseDays: 60, mainHomeDays: 50 });
    expect(dwellingUseOf(moved)).toBe("personal_use");
    expect(rentalShare(moved)).toBeCloseTo(200 / 260, 10);
  });
});
