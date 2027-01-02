/*
 * IRC §1411(a), (b), (d), irs-8960-inst-2025::sec::who-must-file::b01:
 * include pay in MAGI, but only the $1,500 of interest is investment income.
 * Use the synthetic single filer's decisions, without any explicit form choice.
 */
import { describe, expect, it } from "vitest";
import {
  ADOPTION_KEYS,
  DEPENDENT_CARE_KEYS as CARE,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  COMMUNITY_PROPERTY_KEYS,
  FEDERAL_RETURN_KEYS,
  SPOUSE_KEYS,
  makeAdoptionChildFactKey,
  makeArmedForcesMoveFactKey,
  makeBusinessFactKey,
  makeCommunityPropertyItemFactKey,
  makeDisabilityBeforeMinimumRetirementAgeKey,
  makeDividendFactKey,
  makeEmployeeBusinessExpensesFactKey,
  makeInterestFactKey,
  makeMiscIncomeFactKey,
  makeRetirementDistributionFactKey,
  makeUncollectedWagesFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { magiUpperBound } from "../../../../src/federal/8960/mustFile.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { egweneScenario as base } from "../../../scenarios/synthetic/egwene/index.js";
import { advisory } from "../../../scenarios/synthetic/fera/facts.js";

const { row, evaluate, decisionsWith } = scenarioHarness(base, {
  formId: "form-1040",
  linePrefix: "line.",
});
const identity = [
  ...base.facts.filter((fact) => fact.category === "identity" && fact.key !== "identity.ssn"),
  row("identity", "identity.ssn", "666-00-0067"),
];
const w2 = (box1: number, extra: Partial<W2FactValue> = {}) =>
  row("wages", makeW2FactKey("job"), {
    owner: "taxpayer",
    employerName: "Example",
    employerEin: "00-0000001",
    box1,
    box2: 0,
    box3: Math.min(box1, 176_100),
    box5: box1,
    ...extra,
  });
const household = (amount: number) =>
  row("other", FEDERAL_RETURN_KEYS.householdEmployeeWages, amount);
const waiver = (amount: number) => row("other", FEDERAL_RETURN_KEYS.medicaidWaiverPayments, amount);
const interest = row("investment_income", makeInterestFactKey("bank"), {
  payerName: "Bank",
  box1: 1_500,
});
const bound = (facts: TaxFactRow[]) =>
  magiUpperBound(makeResolverInputs({ facts, decisions: base.decisions }), false);

const care = (expenses: number, carryover = 0) => [
  row("dependents", CARE.benefitsGracePeriodCarryover, carryover),
  row("dependents", CARE.benefitsForfeited, 0),
  row("dependents", CARE.expensesIncurred, expenses),
  row("dependents", CARE.planExclusionLimit, 5_000),
];
const adoption = [
  row("dependents", ADOPTION_KEYS.creditCarryforward, 0),
  row("dependents", makeAdoptionChildFactKey("kit"), {
    firstName: "Kit",
    lastName: "Example",
    birthYear: 2022,
    priorYearBenefits: 17_280,
  }),
];
const firm = (keys?: string[], wages = 3_000) =>
  row("wages", makeUncollectedWagesFactKey("firm"), {
    firmName: "Firm",
    firmTin: "00-0000002",
    reasonCode: "G",
    wages,
    received1099: keys !== undefined,
    form1099Keys: keys,
  });
const official = row("other", makeEmployeeBusinessExpensesFactKey("official"), {
  owner: "taxpayer",
  occupation: "Constable",
  qualification: "fee_basis_official",
  otherExpenses: 1_000,
  reimbursements: { otherThanMeals: 4_000 },
});
const move = row("other", makeArmedForcesMoveFactKey("move"), {
  description: "Change of station",
  certifiesRequirements: true,
  householdGoods: 1_000,
  travel: {},
  governmentReimbursements: 4_000,
});
const plan = (box7: string, amount = 500) =>
  row("retirement", makeRetirementDistributionFactKey("plan", box7), {
    payerName: "Plan",
    box1: amount,
    box2a: amount,
    box7,
    box7IraSepSimple: false,
  });
const wages = w2(198_500);
const sources: [string, string, TaxFactRow[]][] = [
  ["Form 2106 excess", "1a", [wages, official]],
  ["household pay", "1b", [wages, household(3_000)]],
  ["taxable Medicaid waiver", "1d", [wages, waiver(3_000)]],
  ["taxable care benefits", "1e", [w2(198_500, { box10: 3_000 }), ...care(0)]],
  [
    "taxable adoption benefits",
    "1f",
    [w2(198_500, { box12: [{ code: "T", amount: 3_000 }] }), ...adoption],
  ],
  ["Form 8919 wages", "1g", [wages, firm()]],
  ["excess deferrals", "1h_amount", [w2(198_500, { box12: [{ code: "D", amount: 26_500 }] })]],
  ["moving reimbursement excess", "1h_amount", [wages, move]],
];

describe("pay outside W-2 box 1 and the income tests", () => {
  it.each(sources)("%s on line %s brings 57 dollars of investment tax", (_, line, pay) => {
    const facts = [...identity, interest, ...pay];
    const run = evaluate(facts);
    expect(run.line(line)).toBe(line === "1a" ? 201_500 : 3_000);
    expect(run.line("11a")).toBe(203_000);
    expect(run.files("form-8960")).toBe(true);
    expect(run.value("form-8960", "0.line.17")).toBe(57);
    expect(run.value("schedule-2", "0.line.12_net_investment_income_tax")).toBe(57);
    expect(bound(facts)).toBe(203_000);
    // Single tax worksheet: ($203,000 − $15,750) × 24% − $7,153 + $57.
    if (line === "1b") expect(run.line("24")).toBe(37_844);
  });

  it("keeps the $57 with only W-2 wages and interest", () => {
    expect(evaluate([...identity, interest, w2(201_500)]).value("form-8960", "0.line.17")).toBe(57);
  });

  it("does not file at exactly $200,000", () => {
    const run = evaluate([...identity, interest, w2(196_500), household(2_000)]);
    expect(run.line("11a")).toBe(200_000);
    expect(run.files("form-8960")).toBe(false);
    expect(run.missingOf("form-8960")).toEqual([]);
  });

  // Line 1h adds the excess over $23,500 to the disability pension before rounding.
  it.each([
    [24_500.01, 500.01, 1_500, 200_000, 200_000, false],
    [24_500.24, 500.25, 1_500, 200_000, 200_000.24, false],
    [24_500.25, 500.25, 1_501, 200_001, 200_001, true],
  ] as const)(
    "rounds line 1h once with a %s deferral",
    (amount, pension, line1h, agi, estimate, files) => {
      const facts = [
        ...identity,
        interest,
        w2(196_999.75, { box12: [{ code: "D", amount }] }),
        plan("3", pension),
        row("retirement", makeDisabilityBeforeMinimumRetirementAgeKey("plan", "3"), true),
      ];
      const run = evaluate(facts);
      expect(run.line("1a")).toBe(197_000);
      expect(run.line("1h_amount")).toBe(line1h);
      expect(run.line("11a")).toBe(agi);
      expect(run.files("form-8960")).toBe(files);
      expect(run.missingOf("form-8960")).toEqual([]);
      expect(bound(facts)).toBe(estimate);
    },
  );

  // IRC §152(d)(1)(B) tests gross income, even when the return prints a different dollar.
  const grossPayCases: [string, TaxFactRow[], boolean][] = [
    ["household wages", [household(5_199.6)], true],
    ["Medicaid waiver", [waiver(5_199.6)], true],
    ["Form 8919", [firm(undefined, 5_199.6)], true],
    ["excess deferral", [w2(4_199.5, { box12: [{ code: "D", amount: 24_500.1 }] })], true],
    // A $999.60 excess prints as $1,000. Only $5,199.60 was received.
    [
      "rounded move reimbursement",
      [
        w2(4_200),
        { ...move, value: { ...(move.value as object), governmentReimbursements: 1_999.6 } },
      ],
      true,
    ],
    [
      "rounded employee reimbursement",
      [
        w2(4_200),
        {
          ...official,
          value: { ...(official.value as object), reimbursements: { otherThanMeals: 1_999.6 } },
        },
      ],
      true,
    ],
    ["wages alone meet the limit", [w2(5_200), move, official], false],
    ["exact threshold", [household(5_200)], false],
    ["split across lines", [household(3_599.4), waiver(600.4), w2(1_000.2)], false],
  ];
  it.each(grossPayCases)("checks actual gross pay for %s", (_, pay, asks) => {
    const facts = [
      ...identity.filter((fact) => fact.key !== "identity.dob"),
      row("identity", "identity.dob", "03/03/1985"),
      ...pay,
    ];
    expect(evaluate(facts).missing.includes(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer)).toBe(asks);
  });

  it("includes taxable care benefits after sharing wages on a Texas head-of-household return", () => {
    const pay = (owner: "taxpayer" | "spouse", amount: number) =>
      row("other", makeCommunityPropertyItemFactKey(owner), {
        description: owner + " wages",
        line: "wages",
        basis: "community",
        owner,
        amount,
        federalWithholding: 0,
      });
    const facts = [
      ...identity,
      row("identity", SPOUSE_KEYS.firstName, "Kit"),
      row("identity", SPOUSE_KEYS.lastName, "Example"),
      row("identity", SPOUSE_KEYS.ssn, "666-00-0068"),
      row("filing_status", SPOUSE_KEYS.livedApartLastSixMonths, true),
      row("other", COMMUNITY_PROPERTY_KEYS.domicileState, "TX"),
      w2(215_000, { box10: 5_000, box6: 3_252.5 }),
      pay("taxpayer", 215_000),
      pay("spouse", 179_000),
      ...care(3_000),
      row("investment_income", makeInterestFactKey("bank"), { payerName: "Bank", box1: 2_000 }),
      row("other", makeCommunityPropertyItemFactKey("bank"), {
        line: "interest",
        description: "Separate interest",
        amount: 2_000,
        basis: "separate",
        owner: "taxpayer",
      }),
    ];
    const run = evaluate(
      facts,
      decisionsWith("decisions.scope.filing_status", "head_of_household"),
    );
    // 197,000 + 2,000 taxable benefits + 2,000 interest. Medicare uses only the filer's pay.
    expect(run.line("1a")).toBe(197_000);
    expect(run.line("1e")).toBe(2_000);
    expect(run.line("11a")).toBe(201_000);
    expect(run.value("form-8960", "0.line.17")).toBe(38);
    // 33,678 regular tax + 135 additional Medicare tax + 38 investment tax.
    expect(run.line("24")).toBe(33_851);
  });

  it("taxes just the $1,000 over the joint threshold", () => {
    const joint = decisionsWith("decisions.scope.filing_status", "married_filing_jointly");
    const run = evaluate([...identity, interest, w2(246_500), household(3_000)], joint);
    expect(run.value("form-8960", "0.line.17")).toBe(38);
  });

  it("counts a care carryover and a stated adoption benefit even without W-2 benefit boxes", () => {
    const child = adoption[1]!;
    const stated = { ...child, value: { ...(child.value as object), employerBenefits2025: 2_000 } };
    const facts = [...identity, interest, wages, ...care(0, 1_000), adoption[0]!, stated];
    const run = evaluate(facts);
    expect(run.line("1e")).toBe(1_000);
    expect(run.line("1f")).toBe(2_000);
    expect(run.value("form-8960", "0.line.17")).toBe(57);
  });

  it("leaves no form or question when $5,000 of care benefits are excluded", () => {
    const run = evaluate([...identity, interest, w2(198_000, { box10: 5_000 }), ...care(5_000)]);
    expect(run.value("form-2441", "1.line.26_taxable_benefits")).toBe(0);
    expect(run.line("11a")).toBe(199_500);
    expect(run.files("form-8960")).toBe(false);
    expect(run.missingOf("form-8960")).toEqual([]);
  });

  it("keeps the dependent question when excluded benefits would put gross income over $5,200", () => {
    const run = evaluate([...identity, w2(3_000, { box10: 3_000 }), ...care(3_000)]);
    expect(run.value("form-2441", "1.line.26_taxable_benefits")).toBe(0);
    expect(run.missing).toContain(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer);
  });

  it("counts a Form 8919 firm's linked 1099-MISC only once", () => {
    const key = makeMiscIncomeFactKey("firm");
    const misc = row("other", key, { payerName: "Firm", box3: 3_000 });
    expect(bound([wages, interest, firm([key]), misc])).toBe(203_000);
  });

  it("keeps Form 8960 when linked firm wages count once and interest and dividends round up", () => {
    const key = makeMiscIncomeFactKey("firm");
    const facts = [
      ...identity,
      w2(194_002.49),
      firm([key]),
      row("other", key, { payerName: "Firm", box3: 3_000 }),
      row("investment_income", makeInterestFactKey("bank"), { payerName: "Bank", box1: 1_498.5 }),
      row("investment_income", makeDividendFactKey("fund"), { payerName: "Fund", box1a: 1_499.5 }),
    ];
    const run = evaluate(facts);
    // $194,002 + $3,000 + $1,499 + $1,500 exceeds the single threshold by $1.
    expect(run.line("1g")).toBe(3_000);
    expect(run.line("2b")).toBe(1_499);
    expect(run.line("3b")).toBe(1_500);
    expect(run.line("11a")).toBe(200_001);
    expect(run.files("form-8960")).toBe(true);
    expect(run.value("form-8960", "0.line.15")).toBe(1);
    expect(run.value("form-8960", "0.line.17")).toBe(0);
    expect(bound(facts)).toBe(200_000.49);
  });

  it("does not count tips, disability pensions or corrective distributions twice", () => {
    const facts = [
      ...identity,
      w2(196_500, { box8: 1_000 }),
      interest,
      plan("3"),
      plan("8"),
      row("retirement", makeDisabilityBeforeMinimumRetirementAgeKey("plan", "3"), true),
    ];
    const run = evaluate(facts);
    expect(run.line("1c")).toBe(1_000);
    expect(run.line("1h_amount")).toBe(1_000);
    expect(bound(facts)).toBe(200_000);
    expect(run.files("form-8960")).toBe(false);
  });

  it("chooses Form 8995-A for the service business when household pay puts it in phase-in", () => {
    const business = row("self_employment", makeBusinessFactKey("consulting"), {
      ...advisory,
      grossReceipts: 20_000,
      expenses: {},
      w2WagesPaid: 0,
      qualifiedPropertyUbia: 0,
    });
    const run = evaluate([...identity, w2(180_000), household(30_000), business]);
    /*
     * $230,000 less $268 half SE tax and $15,750 standard deduction.
     * ($213,982 − $197,300) / $50,000 = .33364. $19,732 × .66636 = $13,149.
     * 20% gives $2,630 less the phased-in wage limit ($877).
     */
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.files("form-8995")).toBe(false);
    expect(run.value("form-8995-a", "1.line.33")).toBe(213_982);
    expect(run.line("13a")).toBe(1_753);
    expect(run.line("16")).toBe(44_976);
  });
});
