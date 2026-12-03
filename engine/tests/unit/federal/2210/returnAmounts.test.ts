/*
 * Form 2210 Part I from the return: when the return's amounts leave a line 2
 * tax unknown, the form is a gap, not a penalty that is too low.
 */

import { describe, expect, it } from "vitest";
import { form2210Outcome, type Form2210Info } from "../../../../src/federal/2210/outcome.js";
import { yearColumnAmounts } from "../../../../src/federal/2210/returnAmounts.js";
import { unsupported } from "../../../../src/types.js";

/* A single filer with $50,000 withheld, a $60,000 2024 tax and $280,000 of 2024 AGI. */
const info = {
  filingStatus: "single",
  mustFile: { "form-2210": { value: true } },
  form2210: {
    estimatedPayments: [],
    priorYearTax: 60000,
    priorYearAgi: 280000,
    noTwelveMonthReturn: false,
    jointReturn2024: false,
    waiver: { request: "part", amount: 10 },
    annualizedPeriodsIncomplete: false,
  },
} as unknown as Form2210Info;

const returnAmounts = {
  "form-1040.line.22": 70000,
  "form-1040.line.25d": 50000,
  "form-1040.line.33": 50000,
};

describe("Form 2210 Part I line 2: household employment taxes (line-2::b01)", () => {
  it("Schedule H Part III: Schedule 2 line 9 (Schedule H line 26) counts on line 2", () => {
    const outcome = form2210Outcome(
      {
        ...returnAmounts,
        "schedule-h.0.line.9_yes": true,
        "schedule-h.1.line.27_yes": true,
        "schedule-h.1.line.26": 9600,
        "schedule-2.0.line.9_household_employment_taxes": 9600,
      },
      info,
    );
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line2: 9600 });
  });

  it("Schedule H Part III with line 26 still blank: the form waits", () => {
    const outcome = form2210Outcome(
      { ...returnAmounts, "schedule-h.0.line.9_yes": true, "schedule-h.1.line.27_yes": true },
      info,
    );
    expect(outcome.kind).toBe("waiting");
  });

  it("Schedule H line 9 No: Schedule 2 line 9 counts on line 2", () => {
    const outcome = form2210Outcome(
      {
        ...returnAmounts,
        "schedule-h.0.line.9_no": true,
        "schedule-2.0.line.9_household_employment_taxes": 9180,
      },
      info,
    );
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line2: 9180, line4: 79180 });
  });

  it("Schedule 3 line 13z holding only the Form 8689 credit: line 6 takes it (line-6::b01)", () => {
    const outcome = form2210Outcome(
      {
        ...returnAmounts,
        "schedule-3.0.line.13z_amount": 3628,
        "form-8689.0.line.41_smaller_of_36_or_40": 3000,
        "form-8689.0.line.46_amount_to_pay_with_return": 628,
      },
      info,
    );
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line6: 53628 });
  });

  it("Schedule 3 line 13z with more than the Form 8689 credit: still a gap", () => {
    const outcome = form2210Outcome(
      {
        ...returnAmounts,
        "schedule-3.0.line.13z_amount": 4000,
        "form-8689.0.line.41_smaller_of_36_or_40": 3000,
      },
      info,
    );
    expect(outcome.kind).toBe("gap");
  });

  it("no Schedule H: the form figures as before", () => {
    const outcome = form2210Outcome(returnAmounts, info);
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line2: 0, line4: 70000, line9: 63000 });
  });
});

/*
 * Law audit 2210-F1: a line 2, 3 or 6 amount that another form cannot compute
 * makes Part I a gap, and one that waits makes it wait; neither counts as $0.
 * The finding's case: $10,000 on Form 1040 line 22, nothing withheld, no 2024
 * return, and a Form 5329 tax that Schedule 2 line 8 cannot compute.
 */
describe("Form 2210 Part I: a gap or a wait on another form reaches Part I (2210-F1)", () => {
  const noPriorYear = {
    ...info,
    form2210: {
      ...info.form2210,
      priorYearTax: undefined,
      noTwelveMonthReturn: true,
      noLiabilityFullYearResident: false,
      waiver: undefined,
    },
  } as unknown as Form2210Info;
  const finding = {
    "form-1040.line.22": 10000,
    "form-1040.line.25d": 0,
    "form-1040.line.33": 0,
  };
  const gap = unsupported("an amount the engine cannot compute");

  it("Schedule 2 line 8 is a gap: Part I is a gap, not line 2 of $0", () => {
    const outcome = form2210Outcome(
      { ...finding, "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts": gap },
      noPriorYear,
    );
    expect(outcome.kind).toBe("gap");
  });

  it("the same return with line 8 at $2,000: line 4 is $12,000", () => {
    const outcome = form2210Outcome(
      { ...finding, "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts": 2000 },
      noPriorYear,
    );
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line2: 2000, line4: 12000, line9: 10800 });
  });

  it.each([
    ["form-1040.line.22"],
    ["form-1040.line.29"],
    ["form-1040.line.32"],
    ["schedule-3.0.line.9"],
    ["schedule-3.0.line.11"],
    ["form-8689.0.line.41_smaller_of_36_or_40"],
  ])("%s is a gap: Part I is a gap", (fieldId) => {
    const outcome = form2210Outcome({ ...finding, [fieldId]: gap }, noPriorYear);
    expect(outcome.kind).toBe("gap");
  });

  it("Form 1040 line 33 waits (line 27a or 28 is not final): Part I waits", () => {
    const { ["form-1040.line.33"]: _line33, ...waiting } = finding;
    expect(form2210Outcome(waiting, noPriorYear).kind).toBe("waiting");
  });

  it("Form 8689 files and its line 41 waits: Part I waits", () => {
    const with8689 = {
      ...noPriorYear,
      mustFile: { ...noPriorYear.mustFile, "form-8689": { value: true } },
    } as unknown as Form2210Info;
    expect(form2210Outcome(finding, with8689).kind).toBe("waiting");
  });
});

/*
 * Law audit 2210-F3, the finding's case: $50,000 on line 1, a $40,000 applicable
 * net tax liability under section 1062(a), nothing withheld, no 2024 return.
 * Line 3 is $30,000, line 4 $20,000 and line 9 $18,000 (line-3::b01).
 */
describe("Form 2210 line 3: 75% of a section 1062(a) net tax liability (2210-F3)", () => {
  it("line 3 is $30,000 and line 9 $18,000", () => {
    const landowner = {
      ...info,
      form2210: {
        ...info.form2210,
        priorYearTax: undefined,
        noTwelveMonthReturn: true,
        noLiabilityFullYearResident: false,
        waiver: undefined,
        section1062NetTaxLiability: 40000,
      },
    } as unknown as Form2210Info;
    const outcome = form2210Outcome(
      { "form-1040.line.22": 50000, "form-1040.line.25d": 0, "form-1040.line.33": 0 },
      landowner,
    );
    expect(outcome.kind).toBe("figured");
    if (outcome.kind !== "figured") return;
    expect(outcome.result.partI).toMatchObject({ line3: 30000, line4: 20000, line9: 18000 });
  });
});

/*
 * Law audit 2210-F13: Schedule AI line 30 is the period's "actual wages ...
 * subject to social security tax" (irs-2210-face-2025::sec::face-part-ii-2::b01).
 * Schedule SE skips line 8d when line 8a is $176,100 or more, so column (d)
 * takes line 8a then: $180,000 of wages leaves no room on line 31.
 */
describe("Schedule AI column (d) line 30 with wages over the wage base (2210-F13)", () => {
  const year = {
    "form-1040.line.11a": 230000,
    "form-1040.line.18": 40000,
    "form-1040.line.22": 40000,
    "schedule-se.0.line.6": 46175,
    "schedule-se.0.line.8a": 180000,
  };
  it("line 30 is Schedule SE line 8a when line 8d is blank", () => {
    expect(yearColumnAmounts(year, info)?.socialSecurityWages).toBe(180000);
  });
  it("line 30 is line 8d when Schedule SE fills it", () => {
    const filled = { ...year, "schedule-se.0.line.8a": 90000, "schedule-se.0.line.8d": 95000 };
    expect(yearColumnAmounts(filled, info)?.socialSecurityWages).toBe(95000);
  });
});
