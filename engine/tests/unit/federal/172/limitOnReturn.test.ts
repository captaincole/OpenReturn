/*
 * 2025 IRC §172(a)(2). Each cap uses a second set of figures, before any
 * carryovers. The actual return must then recalculate its income and deductions.
 */
import { describe, expect, it, vi } from "vitest";
import { evaluateForms } from "../../../../src/evaluateForms.js";
import {
  AMT_ADJUSTMENT_KEYS,
  makeDividendFactKey,
  makeRentalFactKey,
  makeSocialSecurityFactKey,
  makeStudentLoanInterestFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  MORTGAGE_KEYS,
  NOL_KEYS,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  STATE_INCOME_TAX_KEYS,
  STUDENT_LOAN_KEYS,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import * as filing from "../../../../src/filesWhenItsLines.js";
import { readyToFile } from "../../../../src/index.js";
import { scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";

const { row, decision, evaluate } = scenarioHarness(wren, {
  formId: "form-1040",
  linePrefix: "line.",
});
const loss = (carryoverTo2025: number, yearOfLoss = 2022) => ({
  yearOfLoss,
  carryoverTo2025,
  excessBusinessLossQbi: 0,
});
const carryovers = (rows: unknown) => row("other", NOL_KEYS.carryovers, rows);
const deduction = (run: ReturnType<typeof evaluate>) => run.value("schedule-1", "0.line.8a");

interface Case {
  wages: number;
  single?: boolean;
  senior?: boolean;
  itemize?: boolean;
  extra?: TaxFactRow[];
}

function inputs({ wages, single, senior, itemize, extra = [] }: Case) {
  const facts = [
    ...wren.facts.filter(
      (fact) =>
        fact.category === "identity" && (!single || !fact.key.startsWith("identity.spouse.")),
    ),
    row("wages", makeW2FactKey("sample"), {
      employerName: "Sample",
      employerEin: "00-0000001",
      box1: wages,
      box2: 0,
      box3: wages,
      box5: wages,
      box13: { retirementPlan: true },
    }),
    ...extra,
  ].map((fact) => {
    if (fact.key === "identity.ssn") return { ...fact, value: "666-00-0101" };
    if (fact.key === SPOUSE_KEYS.ssn) return { ...fact, value: "666-00-0102" };
    if (fact.key === "identity.dob" && senior) return { ...fact, value: "03/22/1958" };
    return fact;
  });
  const decisions = [
    ...(single ? [decision("decisions.scope.filing_status", "single")] : []),
    ...(itemize ? [decision("decisions.itemize_vs_standard", "itemized")] : []),
    ...wren.decisions,
  ];
  return { facts, decisions };
}

function calculate(test: Case, rows?: unknown) {
  const { facts, decisions } = inputs(test);
  if (rows !== undefined) {
    facts.push(carryovers(rows));
    if (!test.single) facts.push(row("other", NOL_KEYS.spousesMarriedAllYears, true));
  }
  return evaluate(facts, decisions);
}

const benefits: Case = {
  wages: 40_000,
  extra: [
    row("retirement", makeSocialSecurityFactKey("example"), {
      payerName: "Social Security Administration",
      box3: 24_000,
      box5: 24_000,
    }),
  ],
};

const itemizer: Case = {
  wages: 100_000,
  itemize: true,
  extra: [
    row("medical", "medical.expenses_total", 17_500),
    row("state_local_tax", STATE_INCOME_TAX_KEYS.estimatedPayments, 4_000),
    row("state_local_tax", STATE_INCOME_TAX_KEYS.priorYearBalancePaid, 0),
    row("state_local_tax", "state_local_tax.real_estate", 6_000),
    row("state_local_tax", "state_local_tax.personal_property", 0),
    row("mortgage", MORTGAGE_KEYS.interestForm1098, 30_000),
    row("mortgage", MORTGAGE_KEYS.outstandingPrincipalForm1098, 500_000),
    row("charitable", "charitable.cash", 0),
    row("charitable", "charitable.noncash", 0),
    row("charitable", "charitable.carryover", 0),
  ],
};

const senior = { wages: 90_000, single: true, senior: true };

describe("The 80% limit on Schedule 1 line 8a", () => {
  it("refigures taxable Social Security on both sides of the deduction", () => {
    // 6,000 + 85% x 8,000 = 12,800. 80% x (52,800 − 31,500) = 17,040.
    expect(calculate(benefits).line("6b")).toBe(12_800);
    const run = calculate(benefits, [loss(20_000)]);
    expect(deduction(run)).toBe(17_040);
    expect(run.line("8")).toBe(-17_040);
    expect(run.line("6b")).toBe(1_480);
    expect(run.line("11a")).toBe(24_440);
    for (const id of ["15", "16", "24"]) expect(run.line(id), id).toBe(0);
  });

  it("refigures the 7.5% floor on medical costs", () => {
    expect(calculate(itemizer).line("12e")).toBe(50_000);
    const run = calculate(itemizer, [loss(60_000)]);
    expect(deduction(run)).toBe(40_000);
    expect(run.line("11a")).toBe(60_000);
    expect(run.value("schedule-a", "0.line.4_net_medical_dental")).toBe(13_000);
    expect(run.line("12e")).toBe(53_000);
    expect(run.line("15")).toBe(7_000);
  });

  it("keeps the standard election while the comparison runs its own itemized limit", () => {
    const run = calculate({ ...itemizer, itemize: false }, [loss(60_000)]);
    expect(deduction(run)).toBe(54_800);
    expect(run.line("15")).toBe(13_700);
    expect(run.result.deductions.comparison?.federal?.itemized).toBe(53_000);
  });

  it("takes Schedule 1-A off before limiting the loss", () => {
    // 6,000 − 6% x 15,000 = 5,100. 80% x (90,000 − 17,750 − 5,100).
    expect(calculate(senior).line("13b")).toBe(5_100);
    const run = calculate(senior, [loss(60_000)]);
    expect(deduction(run)).toBe(53_720);
    expect(run.line("11a")).toBe(36_280);
    expect(run.line("13b")).toBe(6_000);
    expect(run.line("15")).toBe(12_530);
  });

  it("leaves out the qualified business income deduction on line 13a", () => {
    const dividends = row("investment_income", makeDividendFactKey("fund"), {
      payerName: "Sample Fund",
      box1a: 1_000,
      box5: 1_000,
    });
    const run = calculate({ wages: 60_000, extra: [dividends] }, [loss(60_000)]);
    expect(run.line("13a")).toBe(200);
    expect(deduction(run)).toBe(23_600);
    expect(run.line("15")).toBe(5_700);
  });

  it("refigures an IRA deduction phased out halfway between $79,000 and $89,000", () => {
    const ira = {
      single: true,
      wages: 84_000,
      extra: [
        row("retirement", makeTraditionalIraFactKey("taxpayer"), {
          contributions: 7_000,
          basisPriorYears: 0,
          contributionsMadeIn2026: 0,
        }),
      ],
    };
    expect(calculate(ira).value("schedule-1", "1.line.20")).toBe(3_500);
    const run = calculate(ira, [loss(60_000)]);
    expect(deduction(run)).toBe(51_800);
    expect(run.value("schedule-1", "1.line.20")).toBe(7_000);
    expect(run.line("11a")).toBe(25_200);
    expect(run.line("15")).toBe(9_450);
  });

  it("refigures student loan interest phased out halfway between $85,000 and $100,000", () => {
    const student = {
      single: true,
      wages: 92_500,
      extra: [
        row("education", makeStudentLoanInterestFactKey("lender"), {
          lenderName: "Sample Lender",
          box1: 2_500,
        }),
        row("education", STUDENT_LOAN_KEYS.claimedAsDependent, false),
      ],
    };
    expect(calculate(student).value("schedule-1", "1.line.21")).toBe(1_250);
    const run = calculate(student, [loss(70_000)]);
    expect(deduction(run)).toBe(60_400);
    expect(run.value("schedule-1", "1.line.21")).toBe(2_500);
    expect(run.line("11a")).toBe(29_600);
    expect(run.line("15")).toBe(13_850);
  });

  it("refigures the Form 8582 allowance for an actively managed rental", () => {
    const rental = {
      single: true,
      wages: 120_000,
      extra: [
        row("rental", RENTAL_KEYS.realEstateProfessional, false),
        row("rental", RENTAL_KEYS.paymentsRequire1099, false),
        row("rental", makeRentalFactKey("rental"), {
          propertyType: "single_family",
          address: { street: "1 Sample Street", city: "Austin", state: "TX", zip: "78701" },
          fairRentalDays: 365,
          personalUseDays: 0,
          rentsReceived: 10_000,
          expenses: { taxes: 40_000 },
          activeParticipation: true,
          allInvestmentAtRisk: true,
          priorYearUnallowedLoss: 0,
        } satisfies RentalFactValue),
      ],
    };
    // Without the loss, half of $150,000 − $120,000 limits the allowance.
    expect(calculate(rental).value("form-8582", "0.line.9_special_allowance")).toBe(15_000);
    const run = calculate(rental, [loss(80_000)]);
    expect(deduction(run)).toBe(71_400);
    expect(run.value("form-8582", "0.line.6_modified_agi")).toBe(48_600);
    expect(run.value("form-8582", "0.line.9_special_allowance")).toBe(25_000);
    expect(run.line("11a")).toBe(23_600);
    expect(run.line("15")).toBe(7_850);
  });

  it.each([
    [benefits, 20_000, 17_040],
    [itemizer, 60_000, 40_000],
    [senior, 60_000, 53_720],
  ] as const)("matches the same allowed deduction from 2016, case %#", (test, amount, allowed) => {
    const run = calculate(test, [loss(amount)]);
    const control = calculate(test, [loss(allowed, 2016)]);
    for (const id of ["6b", "8", "11a", "12e", "13b", "15", "16", "24"]) {
      expect(run.line(id), id).toEqual(control.line(id));
    }
  });

  it("deducts the older loss in full and first, even in reverse input order", () => {
    expect(deduction(calculate(benefits, [loss(20_000, 2016)]))).toBe(20_000);
    const run = calculate(benefits, [loss(20_000), loss(20_000, 2016)]);
    expect(deduction(run)).toBe(21_040);
    expect(run.line("11a")).toBe(18_960);
  });

  it.each([
    [60_000, 20_000, 20_000],
    [60_000, 60_000, 22_800],
    [30_000, 20_000, 0],
  ])("on wages of %i, deducts %i up to the limit", (wages, amount, expected) => {
    expect(deduction(calculate({ wages }, [loss(amount)]))).toBe(expected);
  });

  it("only runs the extra calculation for a positive limited carryover", () => {
    const spy = vi.spyOn(filing, "withFormsFiledByTheirLines");
    try {
      const { facts, decisions } = inputs({ wages: 60_000 });
      for (const [rows, passes] of [
        [undefined, 1],
        [[], 1],
        [[loss(0)], 1],
        [[loss(20_000, 2016)], 1],
        [[loss(60_000)], 2],
      ] as const) {
        spy.mockClear();
        const run = evaluateForms(2025, rows ? [...facts, carryovers(rows)] : facts, decisions);
        expect(spy).toHaveBeenCalledTimes(passes);
        if (rows === undefined) {
          expect(run.attachments).toEqual([]);
          const taxable = run.forms
            .get("form-1040")
            ?.fields.find((field) => field.fieldId === "form-1040.line.15");
          expect(taxable?.result).toMatchObject({ ok: true, value: 28_500 });
        }
      }
    } finally {
      spy.mockRestore();
    }
  });
});

describe("What the return still needs", () => {
  const test = { wages: 60_000 };
  it("asks for the year and amount instead of accepting a lump sum", () => {
    const run = calculate(test, 20_000);
    expect(run.pending.pendingFacts).toContain(NOL_KEYS.carryovers);
    expect(readyToFile(run.pending)).toBe(false);
    expect(run.line("11a")).toBeUndefined();
    expect(run.result.attachments).toEqual([]);
  });

  it("keeps the Schedule 1-A question and names the missing deduction on line 8a", () => {
    const { facts, decisions } = inputs(senior);
    const run = evaluate(
      [...facts.filter((fact) => fact.key !== "identity.ssn"), carryovers([loss(60_000)])],
      decisions,
    );
    expect(run.pending.pendingFacts).toContain("identity.ssn");
    expect(run.field("schedule-1", "0.line.8a")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("13b"),
    });
    expect(run.line("15")).toBeUndefined();
  });

  it("asks a joint filer about a change of marriage even without a current loss", () => {
    const { facts, decisions } = inputs(test);
    const run = evaluate([...facts, carryovers([loss(20_000)])], decisions);
    expect(run.files("form-172")).toBe(false);
    expect(run.pending.pendingFacts).toContain(NOL_KEYS.spousesMarriedAllYears);
  });

  it.each([2025, 2021.5])("asks again for an invalid loss year %s", (year) => {
    const run = calculate(test, [loss(10_000, year)]);
    expect(run.pending.pendingFacts).toEqual([NOL_KEYS.carryovers]);
    expect(deduction(run)).toBeUndefined();
  });

  it("asks for one copy per year and a single limit statement, even without a 2025 Form 172", () => {
    const rows = [loss(5_000, 2016), loss(30_000), loss(1_000, 2023)];
    const keys = [
      "attachment.schedule-1.nol-form-172.2016",
      "attachment.schedule-1.nol-form-172.2022",
      "attachment.schedule-1.nol-form-172.2023",
      "attachment.schedule-1.nol-limit",
    ];
    const first = calculate(test, rows);
    expect(first.files("form-172")).toBe(false);
    expect(first.result.attachments.map((item) => item.key)).toEqual(keys);
    expect(first.pending.pendingFacts).toEqual(keys);
    const documents = keys.map((key, i) => row("other", key, { documentId: "paper-" + i }));
    const complete = calculate({ ...test, extra: documents }, [...rows].reverse());
    expect(readyToFile(complete.pending)).toBe(true);
    expect(deduction(complete)).toEqual(deduction(first));
    expect(complete.result.attachments.map((item) => item.documentId)).toEqual([
      "paper-0",
      "paper-1",
      "paper-2",
      "paper-3",
    ]);
  });

  it("asks for no limit statement for older losses and no papers for zero or expired rows", () => {
    const run = calculate(test, [loss(10_000, 2016), loss(0), loss(1_000, 2004)]);
    expect(run.pending.pendingFacts).toEqual(["attachment.schedule-1.nol-form-172.2016"]);
  });
});

describe("Form 6251 line 2f when line 2e adds the loss back", () => {
  const key = AMT_ADJUSTMENT_KEYS.atnolCarryover;
  const joint = { ...benefits, wages: 150_000 };

  // Supply the loss papers so the alternative loss is the only outstanding answer.
  function withPapers(test: Case, regular: ReturnType<typeof loss>, alternative?: unknown) {
    const papers = ["attachment.schedule-1.nol-form-172." + regular.yearOfLoss];
    if (regular.yearOfLoss >= 2018) papers.push("attachment.schedule-1.nol-limit");
    const extra = [
      ...(test.extra ?? []),
      ...papers.map((name, i) => row("other", name, { documentId: "paper-" + i })),
    ];
    if (alternative !== undefined) extra.push(row("other", key, alternative));
    return calculate({ ...test, extra }, [regular]);
  }

  /*
   * MFJ tax table at $19,228, $37,728 and $33,700. Before line 2f,
   * 26% of AMTI over $137,000 gives $6,460, $21,670 and $16,380.
   */
  it.each([
    [joint, loss(120_000), 111_120, 6_460, 1_923],
    [{ ...benefits, wages: 200_000 }, loss(200_000), 151_120, 21_670, 4_050],
    [{ wages: 200_000 }, loss(200_000), 134_800, 16_380, 3_570],
    [joint, loss(111_120, 2016), 111_120, 6_460, 1_923],
  ] as const)(
    "asks before settling tax and accepts zero or an amount, case %#",
    (test, regular, added, without, withLoss) => {
      const waiting = withPapers(test, regular);
      expect(waiting.files("form-6251")).toBe(true);
      expect(waiting.value("form-6251", "0.line.2e_net_operating_loss_deduction")).toBe(added);
      expect(waiting.missingOf("form-6251")).toEqual([key]);
      expect(waiting.pending.pendingFacts).toEqual([key]);
      expect(readyToFile(waiting.pending)).toBe(false);
      // The provisional total can include extra AMT until the separate answer arrives.

      const zero = withPapers(test, regular, 0);
      expect(readyToFile(zero.pending)).toBe(true);
      expect(zero.value("form-6251", "0.line.11_amt")).toBe(without - withLoss);
      expect(zero.line("24")).toBe(without);

      const full = withPapers(test, regular, regular.carryoverTo2025);
      expect(readyToFile(full.pending)).toBe(true);
      expect(full.files("form-6251")).toBe(false);
      expect(full.line("24")).toBe(withLoss);
    },
  );

  it("takes the separately stated amount even when Form 6251 still files", () => {
    const run = withPapers(joint, loss(120_000), 10_000);
    expect(readyToFile(run.pending)).toBe(true);
    expect(run.value("form-6251", "0.line.2f_alternative_tax_nol_deduction")).toBe(-10_000);
    expect(run.value("form-6251", "0.line.11_amt")).toBe(1_937);
    expect(run.line("24")).toBe(3_860);
  });

  it.each(["unknown", -1])("asks again for an invalid alternative loss %s", (answer) => {
    const run = withPapers(joint, loss(120_000), answer);
    expect(run.pending.pendingFacts).toEqual([key]);
    expect(readyToFile(run.pending)).toBe(false);
  });

  it.each([
    [benefits, 20_000],
    [itemizer, 60_000],
    [senior, 60_000],
  ] as const)("adds no question when Form 6251 does not file, case %#", (test, amount) => {
    const run = withPapers(test, loss(amount));
    expect(run.files("form-6251")).toBe(false);
    expect(run.pending.pendingFacts).not.toContain(key);
  });

  it("asks nothing for a zero deduction even when Form 6251 files", () => {
    const { facts, decisions } = inputs({ wages: 30_000 });
    const run = evaluate(
      [...facts, carryovers([loss(60_000)]), row("other", NOL_KEYS.spousesMarriedAllYears, true)],
      [decision("decisions.scope.must_file_6251", true), ...decisions],
    );
    expect(run.files("form-6251")).toBe(true);
    expect(deduction(run)).toBe(0);
    expect(run.pending.pendingFacts).not.toContain(key);
  });
});
