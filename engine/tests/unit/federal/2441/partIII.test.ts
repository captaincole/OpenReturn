/* Source: 2025 Form 2441 and instructions, Part III (lines 12 to 31). */

import { describe, expect, it } from "vitest";
import { DEPENDENT_CARE_KEYS } from "../../../../src/facts/index.js";
import type {
  DependentCarePersonRow,
  Form2441FilingInfo,
} from "../../../../src/federal/2441/filingInfo.js";
import { partIIIBindings } from "../../../../src/federal/2441/partIII.js";

type Binding = (form: Record<string, unknown>, info: Form2441FilingInfo) => unknown;

const person = (expensesPaid: number): DependentCarePersonRow => ({
  factKey: `dependent_care.qualifying_person.p${expensesPaid}`,
  expensesPaid,
});

/* A single filer with $80,000 of wages and $5,000 in W-2 box 10. */
const BASE: Form2441FilingInfo = {
  filingStatus: "single",
  dependentCareBenefits: 5000,
  dependentCareBenefitsByW2: [5000],
  dependentCareGracePeriodCarryover: 0,
  dependentCareBenefitsForfeited: 0,
  dependentCareExpensesIncurred: 6000,
  dependentCarePlanExclusionLimit: 5000,
  dependentCarePersons: [person(1000)],
};

/* Line 1e is in line 1z; lines 18 and 19 leave it out. */
const FORM_1040 = {
  "form-1040.line.1a": 80000,
  "form-1040.line.1e": 2000,
  "form-1040.line.1z": 82000,
};

/* Evaluates the Part III bindings against each other and the federal lines given (the 1040 lines above). */
function evaluate(
  info: Form2441FilingInfo,
  federal: Record<string, unknown> = FORM_1040,
): Record<string, unknown> {
  const bindings = partIIIBindings() as Record<string, Binding>;
  const form: Record<string, unknown> = new Proxy(federal, {
    get: (values: Record<string, unknown>, key: string) =>
      key in bindings ? bindings[key](form, info) : values[key],
  });
  return Object.fromEntries(Object.keys(bindings).map((key) => [key.slice(7), form[key]]));
}

const pick = (lines: Record<string, unknown>, prefixes: string[]) =>
  prefixes.map(
    (prefix) => Object.entries(lines).find(([key]) => key.startsWith(`${prefix}_`))?.[1],
  );

describe("Form 2441 Part III", () => {
  it("excludes $5,000 and leaves nothing for the credit", () => {
    const lines = evaluate(BASE);
    expect(pick(lines, ["12", "15", "17", "18", "19", "20", "21", "24", "25", "26"])).toEqual([
      5000, 5000, 5000, 80000, 80000, 5000, 5000, 0, 5000, 0,
    ]);
    expect([lines["22_no"], lines["22_yes"], lines["22_amount"]]).toEqual([true, false, 0]);
    expect(pick(lines, ["27", "28", "29", "30", "31"])).toEqual([
      3000,
      5000,
      0,
      undefined,
      undefined,
    ]);
  });

  it("keeps $1,000 of the $6,000 limit with two qualifying persons", () => {
    const lines = evaluate({
      ...BASE,
      dependentCareExpensesIncurred: 9000,
      dependentCarePersons: [person(4000), person(0)],
    });
    expect(pick(lines, ["27", "28", "29", "30", "31"])).toEqual([6000, 5000, 1000, 4000, 1000]);
  });

  it("taxes the benefits over the expenses incurred", () => {
    const lines = evaluate({ ...BASE, dependentCareExpensesIncurred: 3000 });
    expect(pick(lines, ["17", "20", "25", "26"])).toEqual([3000, 3000, 3000, 2000]);
  });

  it("caps line 21 at a lower plan limit", () => {
    const lines = evaluate({
      ...BASE,
      dependentCareBenefits: 4000,
      dependentCareBenefitsByW2: [4000],
      dependentCarePlanExclusionLimit: 4000,
    });
    expect(pick(lines, ["21", "25"])).toEqual([4000, 4000]);
  });

  it("totals box 10 from both spouses' W-2s and taxes the amount over $5,000", () => {
    const lines = evaluate({
      ...BASE,
      filingStatus: "married_filing_jointly",
      dependentCareBenefits: 8000,
      dependentCareBenefitsByW2: [5000, 3000],
      dependentCareExpensesIncurred: 10000,
      dependentCareStudentOrDisabledSpouse: false,
      dependentCareTaxpayerW2Wages: 50000,
      dependentCareSpouseW2Wages: 30000,
      dependentCareTaxpayerDisabilityWages: 0,
      dependentCareSpouseDisabilityWages: 0,
    });
    expect(pick(lines, ["12", "15", "17", "18", "19", "20", "21", "25", "26"])).toEqual([
      8000, 8000, 8000, 50000, 30000, 8000, 5000, 5000, 3000,
    ]);
  });

  it("takes the taxpayer's business loss off his own earned income on a joint return", () => {
    const info: Form2441FilingInfo = {
      ...BASE,
      filingStatus: "married_filing_jointly",
      hasBusiness: true,
      qbiScheduleSEFiled: false,
      dependentCareSpouseHasBusiness: false,
      dependentCareBenefits: 6000,
      dependentCareBenefitsByW2: [3000, 3000],
      dependentCareExpensesIncurred: 5000,
      dependentCareStudentOrDisabledSpouse: false,
      dependentCareTaxpayerW2Wages: 19500,
      dependentCareSpouseW2Wages: 22000,
      dependentCareTaxpayerDisabilityWages: 0,
      dependentCareSpouseDisabilityWages: 0,
    };
    const federal = {
      "form-1040.line.1a": 41500,
      "form-1040.line.1e": 6000,
      "form-1040.line.1z": 47500,
      "schedule-1.0.line.3": -31000,
    };
    expect(pick(evaluate(info, federal), ["18", "19", "20", "25", "26"])).toEqual([
      -11500, 22000, 0, 0, 6000,
    ]);
    // Law audit schedule-se-F2: the spouse's own $1,000 business adds to line 19.
    const person = (owner: "taxpayer" | "spouse", profit: number) => ({
      owner,
      files: false,
      lines: {},
      scheduleCNetProfit: profit,
      scheduleCNetProfitWaits: false,
      farmNetProfitWaits: false,
      activityShares: [],
    });
    const spouseBusiness = evaluate(
      {
        ...info,
        dependentCareSpouseHasBusiness: true,
        mustFile: {
          "schedule-se": {
            decisionKey: "decisions.scope.must_file_schedule_se",
            value: false,
            derivation: undefined,
          },
        },
        scheduleSEPeople: [person("taxpayer", -31000), person("spouse", 1000)],
      },
      { ...federal, "schedule-1.0.line.3": -30000 },
    );
    expect(pick(spouseBusiness, ["18", "19"])).toEqual([-11500, 23000]);
  });

  it("names the gaps: box 10 over the plan limit, two plans' limit, MFS spouse's earned income", () => {
    expect(
      evaluate({ ...BASE, dependentCareBenefits: 5500, dependentCareBenefitsByW2: [5500] })[
        "12_benefits_received"
      ],
    ).toHaveProperty("unsupported");
    const twoPlans = evaluate({
      ...BASE,
      dependentCareBenefits: 6000,
      dependentCareBenefitsByW2: [3000, 3000],
      dependentCarePlanExclusionLimit: 4000,
    });
    expect(twoPlans["12_benefits_received"]).toHaveProperty("unsupported");
    expect(twoPlans["21_maximum_exclusion"]).toHaveProperty("unsupported");
    const mfs = evaluate({
      ...BASE,
      filingStatus: "married_filing_separately",
      dependentCareMfsTreatedAsUnmarried: false,
    });
    expect(mfs["19_spouse_earned_income"]).toHaveProperty("unsupported");
    expect(mfs["21_maximum_exclusion"]).toBe(2500);
  });

  it("stays blank with no benefits", () => {
    const lines = evaluate({ ...BASE, dependentCareBenefits: 0, dependentCareBenefitsByW2: [] });
    expect(Object.values(lines).every((value) => value === undefined)).toBe(true);
  });
});

describe("Form 2441 line 30: check stated costs before adding the printed amounts", () => {
  /* What line 30 holds: the amount, "asked again", "gap" or undefined. */
  const line30 = (wholeCost: number, paid: number[], more: Partial<Form2441FilingInfo> = {}) => {
    const lines = evaluate({
      ...BASE,
      dependentCareExpensesIncurred: wholeCost,
      dependentCarePersons: paid.map(person),
      ...more,
    });
    const value = lines["30_line_2_col_d_total"] as
      number | { missingFactKeys?: string[]; unsupported?: true } | undefined;
    if (typeof value !== "object") return value;
    return value.unsupported ? "gap" : value.missingFactKeys;
  };
  const ask = (...paid: number[]) => [
    ...paid.map((amount) => person(amount).factKey),
    DEPENDENT_CARE_KEYS.expensesIncurred,
  ];

  it("asks again when a person's cost holds the benefits, or the whole cost leaves them out", () => {
    // $5,500 of care for two children, $5,000 of it paid by the plan.
    expect(line30(5500, [300, 200])).toBe(500);
    expect(line30(5500, [2800, 2700])).toEqual(ask(2800, 2700));
    expect(line30(500, [300, 200])).toEqual(ask(300, 200));
  });

  it("takes a cost over the credit's limit, all of it one child's, and a bill not paid in 2025", () => {
    expect(line30(30000, [25000, 0])).toBe(25000);
    expect(line30(6000, [400, 200])).toBe(600);
  });

  it("allows two rounded payments to add a dollar, but a single payment cannot", () => {
    expect(line30(5501, [251, 251])).toBe(502);
    expect(line30(5500, [252, 251])).toEqual(ask(252, 251));
    const benefits = { dependentCareBenefits: 2200, dependentCareBenefitsByW2: [2200] };
    expect(line30(5002, [2803], benefits)).toEqual(ask(2803));
    expect(line30(5002, [2803, 0], benefits)).toEqual(ask(2803, 0));
    const less = { dependentCareBenefits: 2199.99, dependentCareBenefitsByW2: [2199.99] };
    expect(line30(5002, [2803], less)).toBe(2803);
  });

  it("allows nothing for costs stated with cents or for whole-dollar benefits", () => {
    // With cents on every cost even one cent over the total is a contradiction.
    expect(line30(5500.5, [250.25, 250.25])).toBe(500);
    expect(line30(5500.49, [250.25, 250.25])).toEqual(ask(250.25, 250.25));
    // The total can be understated by 49 cents, a payment overstated by 50.
    expect(line30(5500, [250.25, 250.24])).toBe(500);
    expect(line30(5500, [250.25, 250.25])).toEqual(ask(250.25, 250.25));
    expect(line30(5499.49, [250, 249.99])).toBe(500);
    expect(line30(5499.48, [250, 249.99])).toEqual(ask(250, 249.99));
    // Two independently rounded costs can differ by a dollar.
    expect(line30(5499.75, [100, 150, 250.75])).toBe(501);
    expect(line30(5499.74, [100, 150, 250.75])).toEqual(ask(100, 150, 250.75));
  });

  it("adds the printed column (d) amounts when both people round the same way", () => {
    expect(line30(5501, [250.5, 250.5])).toBe(502);
    expect(line30(5501, [250.49, 250.49])).toBe(500);
  });

  it("checks the actual costs when separate rounding on lines 12 to 16 changes the sum", () => {
    // $1,000.50 + $500.50 - $200.49 = $1,300.51 used, even though line 15 prints $1,302.
    const benefits = {
      dependentCareBenefits: 1000.5,
      dependentCareBenefitsByW2: [1000.5],
      dependentCareGracePeriodCarryover: 500.5,
      dependentCareBenefitsForfeited: 200.49,
    };
    expect(line30(2500.49, [1199.98], benefits)).toBe(1200);
    expect(line30(2500.49, [1199.99], benefits)).toEqual(ask(1199.99));
  });

  it("counts the deduction and the exclusion together, without counting either twice", () => {
    const mixed = {
      dependentCareBenefits: 1000,
      dependentCareBenefitsByW2: [600],
      dependentCareOwnBusinessBenefits: 400,
    };
    expect(line30(2500, [1500], mixed)).toBe(1500);
    expect(line30(2500, [1501], mixed)).toEqual(ask(1501));
    expect(line30(2500, [800], mixed)).toBe(800);
  });

  it("counts the benefits that were used: none forfeited, and those of 2024 used in 2025", () => {
    expect(line30(5500, [2800, 2700], { dependentCareBenefitsForfeited: 5000 })).toBe(5500);
    const carriedOver = { dependentCareBenefits: 1000, dependentCareGracePeriodCarryover: 600 };
    expect(line30(5500, [2200, 1700], carriedOver)).toBe(3900);
    expect(line30(5500, [2300, 2200], carriedOver)).toEqual(ask(2300, 2200));
  });

  it("does not ask when low earned income excludes no benefits, so column (d) is the whole cost", () => {
    const loss = { hasBusiness: true, qbiScheduleSEFiled: false };
    const lines = evaluate(
      { ...BASE, ...loss, dependentCarePersons: [person(4000), person(2000)] },
      { ...FORM_1040, "schedule-1.0.line.3": -90000 },
    );
    expect(pick(lines, ["26", "28"])).toEqual([5000, 0]);
    expect(lines["30_line_2_col_d_total"]).toHaveProperty("unsupported");
  });

  it("does not ask one child's parents with no credit left, unless line 26 would tax the benefits", () => {
    expect(line30(12000, [12000])).toBeUndefined();
    expect(line30(4000, [4000])).toEqual(ask(4000));
  });

  it("leaves a barred provider's payments for two persons a gap", () => {
    expect(line30(5500, [2800, 2700], { dependentCareBarredSplitGap: true })).toBe("gap");
  });
});
