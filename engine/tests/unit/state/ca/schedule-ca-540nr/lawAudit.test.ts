/*
 * Schedule CA (540NR) law audit: Part II lines that the audit found left out
 * or not asked. The base is the synthetic nonresident malenarin (Form 1040
 * line 11b $44,244; she states column E of lines 1a, 2b and Section B line 3).
 */

import { describe, expect, it } from "vitest";
import {
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  caCaliforniaAmountKey,
  OTHER_INCOME_KEYS,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import { columnDOf } from "../../../../../src/state/ca/schedule-ca-540nr/columns.js";
import * as partIV from "../../../../../src/state/ca/schedule-ca-540nr/partIV.js";
import { raganScenario as ragan } from "../../../../scenarios/synthetic/ragan/index.js";
import { malenarin, nr, run, stated, withDecisions, withFacts } from "./helpers.js";

const W2 = malenarin.facts.find((fact) => fact.category === "wages")!;
const withW2 = (change: Partial<W2FactValue>) =>
  withFacts(malenarin.facts, [{ ...W2, value: { ...(W2.value as W2FactValue), ...change } }]);

/* Form 2441's answers for $5,000 of W-2 box 10 benefits with no care expenses: all $5,000 taxable. */
const DEPENDENT_CARE = [
  stated("dependent_care.benefits_forfeited", 0, "dependents"),
  stated("dependent_care.benefits_grace_period_carryover", 0, "dependents"),
  stated("dependent_care.expenses_incurred", 0, "dependents"),
  stated("dependent_care.plan_exclusion_limit", 5000, "dependents"),
];

describe("schedule-ca-540nr-F1: Form 1040 lines 1e and 1h reach Part II and are asked", () => {
  const facts = [...withW2({ box10: 5000 }), ...DEPENDENT_CARE];

  it("$5,000 of taxable dependent care benefits: line 1e, line 1z and line 27 in columns A and D", () => {
    const { value } = run(facts);
    expect(value("form-1040.line.1e")).toBe(5000);
    expect(value(nr("0.line.1e_federal"))).toBe(5000);
    expect(value(nr("0.line.1z_federal"))).toBe(29000);
    // Column D line 27 equals Form 1040 line 11b ($44,244 + $5,000).
    expect(value(nr("3.line.c27_total_ca_law"))).toBe(49244);
    expect(value("form-1040.line.11b")).toBe(49244);
  });

  it("column E of line 1e is asked, then taken: $0 stated keeps line 10 column E at $25,600", () => {
    const asked = run(facts);
    expect(asked.pending()).toContain(caCaliforniaAmountKey("1e"));
    expect(asked.gap(nr("0.line.1e_ca_amounts"))).toBe(false);
    const answered = run([...facts, stated(caCaliforniaAmountKey("1e"), 0)]);
    expect(answered.value(nr("0.line.1e_ca_amounts"))).toBe(0);
    expect(answered.value(nr("2.line.b10_ca_amounts"))).toBe(25600);
    // Line 19a column E figures with the larger total income: 12,000 x 13,550 / 61,244 = 2,655.
    expect(answered.value(nr("2.line.c19a_ca_amounts"))).toBe(2655);
    expect(answered.value(nr("3.line.c27_ca_amounts"))).toBe(10895);
    // Part IV line 3: 10,895 / 49,244 = 0.2212; line 4: 5,706 x 0.2212 = 1,262.
    expect(answered.value(nr("4.part4.4_california_deductions_prorated"))).toBe(1262);
  });

  it("an employer HSA contribution on line 1h column C asks column E of line 1h", () => {
    const { pending, value } = run(withW2({ box12: [{ code: "W", amount: 1500 }] }));
    expect(value(nr("0.line.1h_additions"))).toBe(1500);
    expect(pending()).toContain(caCaliforniaAmountKey("1h"));
  });
});

describe("schedule-ca-540nr-F2: line 8g (Alaska Permanent Fund dividends)", () => {
  const facts = [
    ...malenarin.facts,
    stated(OTHER_INCOME_KEYS.alaskaPermanentFundDividends, 1500, "other"),
  ];

  it("column A copies Schedule 1 line 8g, so lines 8a to 8z add to line 9a", () => {
    const { value } = run(facts);
    expect(value(nr("1.line.b8g_federal"))).toBe(1500);
    expect(value(nr("1.line.b8g_total_ca_law"))).toBe(1500);
  });

  it("column E is asked, and a stated $1,500 reaches line 27 column E", () => {
    const asked = run(facts);
    expect(asked.pending()).toContain(caCaliforniaAmountKey("b8g"));
    const answered = run([...facts, stated(caCaliforniaAmountKey("b8g"), 1500)]);
    expect(answered.value(nr("1.line.b8g_ca_amounts"))).toBe(1500);
    expect(answered.value(nr("2.line.b10_ca_amounts"))).toBe(25600 + 1500);
  });
});

describe("A statutory employee's W-2 is not line 1a wages", () => {
  it("column E of line 1a is not asked", () => {
    const facts = withW2({ box13: { retirementPlan: false, statutoryEmployee: true } }).filter(
      (fact) => fact.key !== caCaliforniaAmountKey("1a"),
    );
    const { pending } = run(facts);
    expect(pending()).not.toContain(caCaliforniaAmountKey("1a"));
  });
});

describe("schedule-ca-540nr-F15: Part IV with total AGI of $0", () => {
  type Line = (form: never, info: never) => unknown;
  /* $50,000 of California wages and a $50,000 Nevada business loss: line 27 is $0 in columns A and D. */
  const form = { "3.line.c27_federal": 0, "4.part4.1_california_agi": 50000 } as never;

  it("column D of line 27 is $0, not blank", () => {
    expect(columnDOf(form, "c27")).toBe(0);
  });

  it("line 3 is 1.0000 (California AGI over $0 of total AGI), so line 4 prorates all of line 2", () => {
    expect((partIV.line3PercentageWholeDigit as Line)(form, {} as never)).toBe(1);
    expect((partIV.line3PercentageDecimalDigits as Line)(form, {} as never)).toBe("0000");
    const withDeduction = {
      ...(form as object),
      "4.part4.2_deductions_from_line_30": 5706,
    } as never;
    expect((partIV.line4ProratedDeductions as Line)(withDeduction, {} as never)).toBe(5706);
  });
});

describe("schedule-ca-540nr-F14: line 30 on a separate return", () => {
  const separate = withDecisions(malenarin.decisions, {
    "decisions.scope.filing_status": "married_filing_separately",
  });
  const SPOUSE_ITEMIZES = CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes;
  const LINE_30 = nr("4.part3.30_itemized_or_standard_deduction");

  it("Form 540NR asks whether the spouse itemizes", () => {
    expect(run(malenarin.facts, separate).pending()).toContain(SPOUSE_ITEMIZES);
  });

  it("the spouse itemizes: line 30 is line 29 ($0 with no itemized deductions), not $5,706", () => {
    const { value, pending } = run([...malenarin.facts, stated(SPOUSE_ITEMIZES, true)], separate);
    expect(pending()).not.toContain(SPOUSE_ITEMIZES);
    expect(value(LINE_30)).toBe(0);
    expect(value("form-540nr.1.line.18_deductions")).toBe(0);
  });

  it("the spouse does not itemize: the $5,706 standard deduction", () => {
    const { value } = run([...malenarin.facts, stated(SPOUSE_ITEMIZES, false)], separate);
    expect(value(LINE_30)).toBe(5706);
  });
});

describe("schedule-ca-540nr-F18: FTB 3523's credit reduces the research expenses on Form 540NR too", () => {
  it("ragan as a nonresident: line 3 column C takes the $15,225 California credit, as Schedule CA (540) does", () => {
    const resident = run(ragan.facts, ragan.decisions);
    expect(resident.value("schedule-ca.0.line.b3_additions")).toBe(15225);
    const nonresident = withDecisions(ragan.decisions, {
      "decisions.scope.must_file_ca_540": false,
      "decisions.scope.must_file_540nr": true,
      "decisions.scope.ca_residency": "non_resident",
    });
    const { value } = run(ragan.facts, nonresident);
    expect(value("form-3523.0.line.17a_regular_credit")).toBe(15225);
    expect(value(nr("1.line.b3_additions"))).toBe(15225);
    expect(value(nr("1.line.b3_subtractions"))).toBe(
      resident.value("schedule-ca.0.line.b3_subtractions"),
    );
  });
});

describe("schedule-ca-540nr-F21: line 3 with a passive Schedule C business", () => {
  it("FTB 3801 files, so line 3 columns B and C are its gap, not the other business's amounts", () => {
    const kayaks = {
      owner: "taxpayer",
      activity: "Kayak rentals",
      code: "532284",
      accountingMethod: "cash",
      materiallyParticipated: false,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 20000,
      expenses: { supplies: 4000 },
    };
    const { result } = run([
      ...malenarin.facts,
      stated("business.kayaks", kayaks, "self_employment"),
    ]);
    const field = (id: string) =>
      result.forms.get("schedule-ca-540nr")?.fields.find((each) => each.fieldId === nr(id))?.result;
    for (const column of ["1.line.b3_subtractions", "1.line.b3_additions"]) {
      expect(field(column)).toMatchObject({ ok: false, unsupported: true });
      expect((field(column) as { reason: string }).reason).toContain("FTB 3801");
    }
  });
});
