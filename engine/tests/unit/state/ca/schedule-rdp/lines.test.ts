/*
 * The California RDP Adjustments Worksheet as pure arithmetic: the published
 * examples of FTB Pub. 737, the limits figured for the couple, the totals and
 * the waits and gaps. No whole return here (form.test.ts has those).
 */

import { describe, expect, it } from "vitest";
import type { RdpPartnerReturnValue } from "../../../../../src/facts/index.js";
import { sum } from "../../../../../src/money.js";
import {
  capitalGainOrLoss,
  columnTotals,
  partnerAnswersMissing,
  type WorksheetInput,
} from "../../../../../src/state/ca/schedule-rdp/lines.js";
import { cellKey, rdpWorksheet } from "../../../../../src/state/ca/schedule-rdp/worksheet.js";

const partner = (lines: RdpPartnerReturnValue["lines"], agi: number): RdpPartnerReturnValue => ({
  adjustedGrossIncome: agi,
  dependentsClaimed: 0,
  studentLoanInterestPaid: 0,
  lines,
});

/* Taxpayer One's own return, with Form 1040 lines 9 and 11b that match its lines. */
function input(
  own: Record<string, number>,
  overrides: Partial<WorksheetInput> = {},
): WorksheetInput {
  const totals = columnTotals((line) => own[line]);
  return {
    mode: "joint",
    californiaStatus: "married_filing_jointly",
    own,
    ownTotalIncome: sum(totals.b10),
    ownAgi: sum(totals.c27),
    ownNetCapital: own["7a"] ?? 0,
    ownStudentLoanInterest: undefined,
    ownExclusions: { savingsBondInterest: 0, adoptionBenefits: 0, americanSamoa: 0 },
    partner: partner({}, 0),
    stated: {},
    required: [],
    ...overrides,
  };
}

const cell = (
  worksheet: ReturnType<typeof rdpWorksheet>,
  line: string,
  column: "a" | "b" | "c" | "d",
) => worksheet.get(cellKey(line, column));

describe("Pub. 737 examples", () => {
  /*
   * ftb-pub-737-2025::sec::instructions-for-california-rdp-adjustments-worksheet::b03 and
   * ::part-i-income-adjustments-worksheet::b01: "($3,000) ($2,000) $2,000 ($3,000)".
   */
  it("line 7a, filing jointly: Chris ($3,000) and Pat ($2,000) adjust $2,000 to ($3,000)", () => {
    const worksheet = rdpWorksheet(
      input({ "7a": -3000 }, { partner: partner({ "7a": -2000 }, -2000) }),
    );
    expect(cell(worksheet, "7a", "a")).toBe(-3000);
    expect(cell(worksheet, "7a", "b")).toBe(-2000);
    expect(cell(worksheet, "7a", "c")).toBe(2000);
    expect(cell(worksheet, "7a", "d")).toBe(-3000);
  });

  // ::part-i-income-adjustments-worksheet-2::b01: "($3,000) $1,500 ($1,500)" and "($2,000) $500 ($1,500)".
  it("line 7a, filing separately: Chris adjusts $1,500 and Pat $500, each to ($1,500)", () => {
    const separately = {
      mode: "separate",
      californiaStatus: "married_filing_separately",
      partner: undefined,
    } as const;
    const chris = rdpWorksheet(input({ "7a": -3000 }, separately));
    expect(cell(chris, "7a", "c")).toBe(1500);
    expect(cell(chris, "7a", "d")).toBe(-1500);
    const pat = rdpWorksheet(input({ "7a": -2000 }, separately));
    expect(cell(pat, "7a", "c")).toBe(500);
    expect(cell(pat, "7a", "d")).toBe(-1500);
    expect(cell(pat, "7a", "b")).toBeUndefined();
  });

  // ::line-20::b03 and ::section-c-3::b01: Chris deducted $5,000; the couple deducts $0.
  it("line 20: Chris's $5,000 IRA deduction with Pat covered by a plan comes to $0", () => {
    const worksheet = rdpWorksheet(
      input(
        { "1a": 120000, c20: 5000 },
        { partner: partner({ "1a": 150000 }, 150000), stated: { c20: -5000 }, required: ["c20"] },
      ),
    );
    expect(cell(worksheet, "c20", "a")).toBe(5000);
    expect(cell(worksheet, "c20", "c")).toBe(-5000);
    expect(cell(worksheet, "c20", "d")).toBe(0);
    expect(cell(worksheet, "c27", "d")).toBe(270000);
  });
});

describe("the capital loss limit for the couple", () => {
  const joint = input({});
  it("a combined loss stops at $3,000 jointly", () => {
    expect(
      capitalGainOrLoss({
        ...joint,
        own: { "7a": -3000 },
        ownNetCapital: -9000,
        partner: partner({ "7a": -3000 }, 0),
      }),
    ).toBe(-3000);
  });
  it("a gain of one partner absorbs the other's loss before the limit", () => {
    // Line 16 of $(4,500) and a $2,000 gain: $(2,500), under the limit.
    expect(
      capitalGainOrLoss({
        ...joint,
        own: { "7a": -3000 },
        ownNetCapital: -4500,
        partner: partner({ "7a": 2000 }, 0),
      }),
    ).toBe(-2500);
  });
  it("a combined gain passes through", () => {
    expect(
      capitalGainOrLoss({
        ...joint,
        own: { "7a": 1000 },
        ownNetCapital: 1000,
        partner: partner({ "7a": 2500 }, 0),
      }),
    ).toBe(3500);
  });
  it("the partner's line 16 replaces a line 7a that is the limit", () => {
    const limited = partner({ "7a": -3000 }, 0);
    expect(partnerAnswersMissing(limited)).toBe(true);
    expect(partnerAnswersMissing({ ...limited, scheduleDLine16: -8000 })).toBe(false);
    expect(
      capitalGainOrLoss({
        ...joint,
        own: { "7a": 5000 },
        ownNetCapital: 5000,
        partner: { ...limited, scheduleDLine16: -8000 },
      }),
    ).toBe(-3000);
  });
  it("a stated home sale exclusion lowers the gain before the limit", () => {
    expect(
      capitalGainOrLoss({
        ...joint,
        own: { "7a": 260000 },
        ownNetCapital: 260000,
        stated: { "7a": -250000 },
      }),
    ).toBe(10000);
  });
  it("no capital line at all leaves line 7a blank", () => {
    expect(capitalGainOrLoss(joint)).toBeUndefined();
  });
});

describe("line 6b, the taxable benefits for the couple", () => {
  it("is never more than 85% of both partners' benefits", () => {
    const worksheet = rdpWorksheet(
      input(
        { "1a": 150000, "6a": 20000, "6b": 17000 },
        { partner: partner({ "6a": 30000, "6b": 0 }, 0) },
      ),
    );
    expect(cell(worksheet, "6b", "d")).toBe(42500);
    expect(cell(worksheet, "6b", "c")).toBe(25500);
  });
  it("is 0 when the couple's provisional income is under the joint base of $32,000", () => {
    const worksheet = rdpWorksheet(
      input({ "1a": 10000, "6a": 12000 }, { partner: partner({ "6a": 12000 }, 0) }),
    );
    expect(cell(worksheet, "6b", "d")).toBe(0);
    expect(cell(worksheet, "6b", "c")).toBeUndefined();
  });
  it("is a gap with a foreign earned income exclusion (Pub. 915)", () => {
    const worksheet = rdpWorksheet(
      input({ "1a": 50000, "6a": 12000 }, { socialSecurityGap: "Pub. 915" }),
    );
    expect(cell(worksheet, "6b", "d")).toMatchObject({ unsupported: true });
    expect(cell(worksheet, "c27", "d")).toMatchObject({ unsupported: true });
  });
});

describe("line 21, the student loan interest deduction for the couple", () => {
  const withLoans = (ownIncome: number, partnerIncome: number) =>
    input(
      { "1a": ownIncome, c21: 2000 },
      {
        ownStudentLoanInterest: 2000,
        partner: {
          ...partner({ "1a": partnerIncome, c21: 500 }, partnerIncome - 500),
          studentLoanInterestPaid: 1500,
        },
      },
    );
  it("is never more than $2,500 for both partners' interest", () => {
    const worksheet = rdpWorksheet(withLoans(60000, 50000));
    expect(cell(worksheet, "c21", "d")).toBe(2500);
    // $2,000 + $500 already deducted: no change.
    expect(cell(worksheet, "c21", "c")).toBeUndefined();
  });
  it("phases out over $170,000 to $200,000 of joint modified AGI", () => {
    // $185,000: half way, so half of $2,500.
    expect(cell(rdpWorksheet(withLoans(100000, 85000)), "c21", "d")).toBe(1250);
    expect(cell(rdpWorksheet(withLoans(120000, 80000)), "c21", "d")).toBe(0);
    expect(cell(rdpWorksheet(withLoans(120000, 80000)), "c21", "c")).toBe(-2500);
  });
  // DECISIONS.md, schedule-rdp-4: the line 7 ratio keeps all its places.
  it("keeps the whole phase-out ratio: $2,000 at $180,000 is $1,333, not $1,334", () => {
    const worksheet = rdpWorksheet(
      input(
        { "1a": 100000, c21: 0 },
        { ownStudentLoanInterest: 2000, partner: partner({ "1a": 80000 }, 80000) },
      ),
    );
    expect(cell(worksheet, "c21", "d")).toBe(1333);
    expect(cell(worksheet, "c21", "c")).toBe(1333);
    expect(cell(worksheet, "c27", "d")).toBe(178667);
  });
  // A partner whose single phase-out took the whole deduction prints no line 21.
  it("counts the partner's interest when the partner deducted none: $2,500 at $150,000", () => {
    const worksheet = rdpWorksheet(
      input(
        { "1a": 40000 },
        {
          partner: { ...partner({ "1a": 110000 }, 110000), studentLoanInterestPaid: 2500 },
        },
      ),
    );
    expect(cell(worksheet, "c21", "d")).toBe(2500);
    expect(cell(worksheet, "c21", "c")).toBe(2500);
    expect(cell(worksheet, "c27", "d")).toBe(147500);
  });
  it("waits for the partner's interest on every joint return, a deduction or not", () => {
    const unanswered = { ...partner({ "1a": 50000 }, 50000), studentLoanInterestPaid: undefined };
    expect(partnerAnswersMissing(unanswered)).toBe(true);
    const missing = input(
      { "1a": 60000 },
      {
        partner: {
          ...partner({ "1a": 50000, c21: 500 }, 49500),
          studentLoanInterestPaid: undefined,
        },
      },
    );
    const worksheet = rdpWorksheet(missing);
    expect(cell(worksheet, "c21", "b")).toBe(500);
    expect(cell(worksheet, "c21", "d")).toBeUndefined();
    expect(cell(worksheet, "c27", "d")).toBeUndefined();
  });
});

describe("totals", () => {
  const worksheet = rdpWorksheet(
    input(
      { "1a": 40000, "2b": 300, b7: 1000, b8a: 2000, b8b: 500, c15: 400 },
      {
        partner: partner({ "1a": 30000, b8d: 1000, b8z: 700, c11: 300 }, 29400),
        stated: { "1h": -1200, c24z: 100 },
      },
    ),
  );
  it("line 9a takes lines 8a, 8d and 8s off", () => {
    expect(cell(worksheet, "b9a", "a")).toBe(-1500);
    expect(cell(worksheet, "b9a", "b")).toBe(-300);
    expect(cell(worksheet, "b9a", "d")).toBe(-1800);
  });
  it("column D's total is column A plus column B plus column C", () => {
    expect(cell(worksheet, "1z", "c")).toBe(-1200);
    expect(cell(worksheet, "c25", "c")).toBe(100);
    expect(cell(worksheet, "c26", "c")).toBe(100);
    expect(cell(worksheet, "b10", "d")).toBe(39800 + 29700 - 1200);
    expect(cell(worksheet, "c26", "d")).toBe(400 + 300 + 100);
    expect(cell(worksheet, "c27", "d")).toBe(39800 + 29700 - 1200 - 800);
  });
  it("lines 10 and 27 print no column C", () => {
    expect(worksheet.has(cellKey("b10", "c"))).toBe(false);
    expect(worksheet.has(cellKey("c27", "c"))).toBe(false);
  });
});

describe("waits and gaps", () => {
  it("column D waits for the partner's return, and columns A and C still print", () => {
    const worksheet = rdpWorksheet(
      input({ "1a": 40000 }, { partner: undefined, stated: { "1h": -100 } }),
    );
    expect(cell(worksheet, "1a", "a")).toBe(40000);
    expect(cell(worksheet, "1h", "c")).toBe(-100);
    expect(cell(worksheet, "1a", "d")).toBeUndefined();
    expect(cell(worksheet, "c27", "d")).toBeUndefined();
  });
  it("column D waits for a required adjustment", () => {
    const worksheet = rdpWorksheet(input({ "1a": 40000, c20: 7000 }, { required: ["c20"] }));
    expect(cell(worksheet, "c20", "d")).toBeUndefined();
  });
  it("column D waits for this filing's own Form 1040", () => {
    const worksheet = rdpWorksheet(input({ "1a": 40000 }, { ownAgi: undefined }));
    expect(cell(worksheet, "c27", "d")).toBeUndefined();
  });
  it("a partner's lines that do not add to the stated AGI are a gap", () => {
    const worksheet = rdpWorksheet(
      input({ "1a": 40000 }, { partner: partner({ "1a": 30000 }, 31000) }),
    );
    expect(cell(worksheet, "c27", "b")).toMatchObject({ unsupported: true });
    expect(cell(worksheet, "1a", "d")).toMatchObject({ unsupported: true });
  });
  it("a column A that does not add to Form 1040 line 9 is a gap", () => {
    const worksheet = rdpWorksheet(
      input({ "1a": 40000 }, { ownTotalIncome: 41000, ownAgi: 41000 }),
    );
    expect(cell(worksheet, "b10", "a")).toMatchObject({ unsupported: true });
    expect(cell(worksheet, "c27", "d")).toMatchObject({ unsupported: true });
  });
});

/*
 * Law audit schedule-rdp-F7: Pub. 915 Worksheet 1 takes Schedule B line 2 with
 * Form 8815 and adds the Form 8839 and Form 4563 exclusions
 * (irs-pub-915-2025::sec::filled-in-worksheet-1-figuring-your-taxable-benefits-2::b01, b02).
 * $20,000 of benefits, $22,000 of wages and $6,000 excluded: $10,000 + $28,000
 * = $38,000 is $6,000 over the $32,000 base, so $3,000 is taxable.
 */
describe("line 6b adds back the exclusions of either return", () => {
  const none = { savingsBondInterest: 0, adoptionBenefits: 0, americanSamoa: 0 };
  const couple = (
    ownExclusions: WorksheetInput["ownExclusions"],
    partnerExclusions = none,
  ) =>
    rdpWorksheet(
      input(
        { "1a": 22000 },
        {
          ownExclusions,
          partner: { ...partner({ "6a": 20000, "6b": 0 }, 0), exclusions: partnerExclusions },
        },
      ),
    );
  it("without an exclusion, nothing is taxable", () => {
    expect(cell(couple(none), "6b", "d")).toBe(0);
  });
  it("this filing's Form 8815 savings bond interest", () => {
    expect(cell(couple({ ...none, savingsBondInterest: 6000 }), "6b", "d")).toBe(3000);
  });
  it("the partner's Form 8839 adoption benefits", () => {
    expect(cell(couple(none, { ...none, adoptionBenefits: 6000 }), "6b", "d")).toBe(3000);
  });
  it("the partner's Form 4563 American Samoa income", () => {
    expect(cell(couple(none, { ...none, americanSamoa: 6000 }), "6b", "d")).toBe(3000);
  });
  it("column D waits while this filing's exclusion waits", () => {
    expect(cell(couple(undefined), "6b", "d")).toBeUndefined();
  });
});

/*
 * Law audit schedule-rdp-F17: the medals and prize money are nontaxable only
 * when AGI with them is not more than $1,000,000 ($500,000 separately)
 * (ftb-pub-737-2025::sec::line-8m::b01; section 74(d)(2)).
 */
describe("line 24c tests the couple's AGI against the medals limit", () => {
  const medalist = (agi: number) =>
    partner({ "1a": agi - 50000, b8m: 50000, c24c: 50000 }, agi - 50000);
  it("$700,000 and $450,000 with the prize: $1,150,000 is over $1,000,000, so line 24c is 0", () => {
    const worksheet = rdpWorksheet(input({ "1a": 700000 }, { partner: medalist(450000) }));
    expect(cell(worksheet, "c24c", "b")).toBe(50000);
    expect(cell(worksheet, "c24c", "d")).toBe(0);
    expect(cell(worksheet, "c27", "d")).toBe(1150000);
  });
  it("under the limit, the prize stays nontaxable", () => {
    const worksheet = rdpWorksheet(input({ "1a": 500000 }, { partner: medalist(450000) }));
    expect(cell(worksheet, "c24c", "d")).toBe(50000);
    expect(cell(worksheet, "c27", "d")).toBe(900000);
  });
  it("a separate return tests this filing's AGI against $500,000", () => {
    const separately = {
      mode: "separate",
      californiaStatus: "married_filing_separately",
      partner: undefined,
    } as const;
    const over = rdpWorksheet(input({ "1a": 480000, b8m: 50000, c24c: 50000 }, separately));
    expect(cell(over, "c24c", "d")).toBe(0);
    expect(cell(over, "c27", "d")).toBe(530000);
    const under = rdpWorksheet(input({ "1a": 400000, b8m: 50000, c24c: 50000 }, separately));
    expect(cell(under, "c24c", "d")).toBe(50000);
  });
});
