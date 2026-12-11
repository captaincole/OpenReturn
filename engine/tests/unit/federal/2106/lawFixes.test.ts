/*
 * The law-audit fixes of Form 2106 (docs/law-audit/fixes/2106.md), each on a
 * whole return: the aviendha (fee-basis official) and rhuarc (reservist)
 * scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  SPOUSE_KEYS,
  type EmployeeBusinessExpensesFactValue,
  type Form2106Vehicle,
} from "../../../../src/facts/index.js";
import { chartRate, sectionDLines } from "../../../../src/federal/2106/depreciation.js";
import { aviendhaScenario } from "../../../scenarios/synthetic/aviendha/index.js";
import { california, federal, LINE_10, SCHEDULE_1_LINE_12 } from "./harness.js";

/* A fee-basis official with no vehicle and only the amounts named. */
const official = (value: Partial<EmployeeBusinessExpensesFactValue>) =>
  federal.expenses("official", {
    vehicles: [],
    parkingTollsTransportation: undefined,
    overnightTravel: undefined,
    otherExpenses: undefined,
    impairmentRelatedWorkExpenses: undefined,
    meals: undefined,
    ...value,
  });

describe("2106-F1: each column of line 8 counts on its own", () => {
  it("a column A excess reimbursement is income on Form 1040 line 1a", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, reimbursements: { otherThanMeals: 800 } }),
    ]);
    expect(run.value("form-1040", "line.1a")).toBe(64000 + 200);
    expect(run.files("form-2106")).toBe(true);
  });

  it("a column A excess and unreimbursed meals: both the income and the deduction", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, meals: 200, reimbursements: { otherThanMeals: 800 } }),
    ]);
    expect(run.value("form-1040", "line.1a")).toBe(64000 + 200);
    expect(run.value("form-2106", LINE_10)).toBe(100);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBe(100);
  });

  it("reimbursements equal to the expenses: no form, no income", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, reimbursements: { otherThanMeals: 600 } }),
    ]);
    expect(run.files("form-2106")).toBe(false);
    expect(run.value("form-1040", "line.1a")).toBe(64000);
  });

  it("a reservist's excess still reaches line 1a", () => {
    const run = california.evaluate([california.expenses("reserve")]);
    expect(run.value("form-1040", "line.1a")).toBe(65400 + 296);
  });
});

describe("2106-F3: the heavy SUV limit is on the business-use cost", () => {
  it("an $80,000 SUV at 75%: section 179 is $31,300, line 38 $37,040", () => {
    const lines = sectionDLines({
      depreciation: {
        basis: 80000,
        method: "200_db",
        subjectToPassengerAutomobileLimits: false,
        heavySportUtilityVehicle: true,
        section179Cost: 80000,
        specialAllowance: "elected_out",
      },
      placedInService: "2025-03-01",
      businessUse: 0.75,
    });
    expect(lines).toMatchObject({ line31: 31300, line32: 28700, line34: 5740, line38: 37040 });
  });
});

describe("2106-F5: a reservist's limit is net of the reimbursements", () => {
  const reservist = (value: Partial<EmployeeBusinessExpensesFactValue>) =>
    california.expenses("reserve", {
      vehicles: [],
      parkingTollsTransportation: undefined,
      meals: undefined,
      ...value,
    });

  it("lodging above the per diem, reimbursed up to it: nothing left on Schedule 1 line 12", () => {
    const run = california.evaluate([
      reservist({
        overnightTravel: 2000,
        lodging: 2000,
        federalPerDiemLodging: 1000,
        reimbursements: { otherThanMeals: 1000 },
      }),
    ]);
    expect(run.value("form-2106", LINE_10)).toBe(1000);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBeUndefined();
  });

  it("meals above the M&IE per diem stay out even with room in column A", () => {
    // Column A is reimbursed in full (4,400 against 4,104); meals: min(1,680, 1,476) × 50%.
    const run = california.evaluate([california.expenses("reserve")]);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBe(738);
  });
});

describe("2106-F6: no evidence, no vehicle deduction", () => {
  const mileage = {
    placedInService: "2025-01-02",
    totalMiles: 5000,
    businessMiles: 1000,
    ownership: "owned" as const,
    method: "standard_mileage" as const,
  };

  it("line 20 No: line 1 is blank and line 10 keeps the other expenses", () => {
    const run = federal.evaluate([
      official({ otherExpenses: 300, vehicles: [mileage], hasEvidence: false, reimbursements: {} }),
    ]);
    expect(run.value("form-2106", "1.line.22_standard_mileage_rate_amount")).toBe(700);
    expect(run.value("form-2106", "0.line.1_vehicle_expense_col_a")).toBeUndefined();
    expect(run.value("form-2106", LINE_10)).toBe(300);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBe(300);
  });

  it("line 20 Yes: the vehicle counts", () => {
    const run = federal.evaluate([
      official({ otherExpenses: 300, vehicles: [mileage], hasEvidence: true, reimbursements: {} }),
    ]);
    expect(run.value("form-2106", LINE_10)).toBe(1000);
  });
});

describe("2106-F7: a married performing artist files jointly unless apart all year", () => {
  const artist = federal.expenses("artist", {
    qualification: "qualified_performing_artist",
    vehicles: [],
    impairmentRelatedWorkExpenses: undefined,
    parkingTollsTransportation: undefined,
    overnightTravel: undefined,
    meals: undefined,
    otherExpenses: 3000,
    reimbursements: {},
    performingArtsEmployersPaid200: 2,
    performingArtsGrossIncome: 14000,
  });
  const lowIncome = federal.otherFacts.map((fact) =>
    fact.category === "wages"
      ? { ...fact, value: { ...(fact.value as object), box1: 14000, box12: [] } }
      : fact,
  );
  const headOfHousehold = federal.decision("decisions.scope.filing_status", "head_of_household");
  const decisions = aviendhaScenario.decisions
    .filter((each) => each.decisionKey !== "decisions.scope.filing_status")
    .concat([headOfHousehold]);
  const livedApartLastSix = (value: boolean) => ({
    ...lowIncome[0]!,
    id: "f-apart-6",
    category: "filing_status",
    key: SPOUSE_KEYS.livedApartLastSixMonths,
    value,
  });

  it("head of household, married, apart only the last 6 months: no deduction", () => {
    const run = federal.evaluate([artist, livedApartLastSix(true)], decisions, lowIncome);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBeUndefined();
  });

  it("head of household, not married: the deduction stands", () => {
    const run = federal.evaluate([artist, livedApartLastSix(false)], decisions, lowIncome);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBe(3000);
  });

  it("head of household with no answer: Form 2106 asks whether the spouse lived apart", () => {
    const run = federal.evaluate([artist], decisions, lowIncome);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBeUndefined();
    expect(run.missing("form-2106")).toContain(SPOUSE_KEYS.livedApartLastSixMonths);
  });
});

describe("2106-F14: a straight-line car with an earlier section 179 or allowance recaptures too", () => {
  const car = (prior: number) =>
    ({
      basis: 30000,
      method: "straight_line",
      subjectToPassengerAutomobileLimits: true,
      priorSection179AndSpecialAllowance: prior,
    }) as const;

  it("business use falls to 40%: line 33 needs the Form 4797 Part IV recapture first", () => {
    expect(typeof chartRate(car(18000), "2024-07-01", 0.4)).toBe("string");
    const stated = chartRate(car(18000), "2024-07-01", 0.4, undefined, true);
    expect(stated).toEqual({ method: "straight_line", percent: 20 });
  });

  it("no earlier section 179 or allowance: straight line goes on, no recapture", () => {
    expect(chartRate(car(0), "2024-07-01", 0.4)).toEqual({ method: "straight_line", percent: 20 });
  });

  /*
   * Pub. 463's example (irs-pub-463-2025::sec::car-used-50-or-less-for-business::b08,
   * b09): a $61,500 car placed in service in September 2021 on 200% DB, used 30%
   * for business in 2025. Excess depreciation $42,260 − $34,110 = $8,150; 2025
   * depreciation $61,500 × 30% × 20% = $3,690, limited to $5,860 × 30% = $1,758.
   */
  const RECAPTURE_KEY = "section_179_recapture.official-vehicle-1";
  const pubCar: Form2106Vehicle = {
    placedInService: "2021-09-15",
    totalMiles: 10000,
    businessMiles: 3000,
    ownership: "owned",
    method: "actual_expenses",
    operatingExpenses: 1000,
    depreciation: { basis: 61500, method: "200_db", subjectToPassengerAutomobileLimits: true },
  };
  const recapture = {
    ...official({}),
    id: "f-recapture",
    key: RECAPTURE_KEY,
    category: "other",
    value: {
      description: "Car",
      column: "section_280f",
      priorDeductions: 42260,
      recomputedDepreciation: 34110,
    },
  };
  const withCar = official({ otherExpenses: 100, vehicles: [pubCar], reimbursements: {} });

  it("waits for the recapture fact of the car, and asks for it by key", () => {
    const run = federal.evaluate([withCar]);
    expect(
      run.value("form-2106", "1.line.33_depreciation_method_percentage_col_a"),
    ).toBeUndefined();
    expect(run.missing("form-2106")).toContain(RECAPTURE_KEY);
  });

  it("with the recapture: line 33 SL 20%, line 38 $1,758, and $8,150 on Schedule 1 line 8z", () => {
    const run = federal.evaluate([withCar, recapture]);
    expect(run.value("form-2106", "1.line.33_depreciation_method_percentage_col_a")).toBe("SL 20%");
    expect(run.value("form-2106", "1.line.34_depreciation_before_limit_col_a")).toBe(3690);
    expect(run.value("form-2106", "1.line.38_allowed_depreciation_col_a")).toBe(1758);
    expect(run.files("form-4797")).toBe(true);
    expect(run.value("schedule-1", "0.line.8z")).toBe(8150);
    expect(run.value("schedule-1", "0.line.8z_type")).toBe("Form 4797");
    expect(run.field("schedule-1", "0.line.4")).not.toMatchObject({ unsupported: true });
  });
});

describe("2106-F17: the standard mileage rate needs it from the first year (or the whole lease)", () => {
  const LINE_22 = "1.line.22_standard_mileage_rate_amount";
  const KEY = "employee_business_expenses.official";
  const older = (value: Partial<Form2106Vehicle> = {}): Form2106Vehicle => ({
    placedInService: "2023-04-01",
    totalMiles: 20000,
    businessMiles: 10000,
    ownership: "owned",
    method: "standard_mileage",
    ...value,
  });
  const run = (vehicle: Form2106Vehicle) =>
    federal.evaluate([official({ otherExpenses: 100, vehicles: [vehicle], reimbursements: {} })]);

  it("an owned 2023 car with no answer: Form 2106 asks, and line 22 waits", () => {
    const result = run(older());
    expect(result.value("form-2106", LINE_22)).toBeUndefined();
    expect(result.missing("form-2106")).toContain(KEY);
  });

  it("the rate since the first year: 10,000 miles × $0.70", () => {
    expect(run(older({ standardMileageSinceFirstYear: true })).value("form-2106", LINE_22)).toBe(
      7000,
    );
  });

  it("actual expenses in an earlier year: the rate is not allowed, and the fact is asked again", () => {
    const result = run(older({ standardMileageSinceFirstYear: false }));
    expect(result.value("form-2106", LINE_22)).toBeUndefined();
    expect(result.missing("form-2106")).toContain(KEY);
  });

  it("a car placed in service in 2025 needs no answer", () => {
    expect(run(older({ placedInService: "2025-04-01" })).value("form-2106", LINE_22)).toBe(7000);
  });
});
