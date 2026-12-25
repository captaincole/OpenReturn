/*
 * FTB 3853 on a whole return: who files, Form 540 lines 92, 96 and 114, what
 * is asked, Part II, and the gaps. The synthetic lelaine scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HEALTH_COVERAGE_KEYS,
  DATE_OF_DEATH_KEYS,
  K1_CATEGORY,
  caScheduleCaAdditionKey,
  caScheduleCaSubtractionKey,
  makeCaHealthCoverageDependentKey,
  makeCaHealthCoverageUnclaimedKey,
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  makeInterestFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type CaHealthCoverageFactValue,
  type ChildInvestmentIncomeFactValue,
  type DependentFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { lelaineScenario as base } from "../../../../scenarios/synthetic/lelaine/index.js";
import { ottilieScenario } from "../../../../scenarios/synthetic/ottilie/index.js";

const FULL_YEAR = "health_coverage.full_year_mec";
const PENALTY = "1.part4.1_shared_responsibility_penalty";
const PART_II = "0.part2.1_income_below_filing_threshold";
const SPOUSE = CA_HEALTH_COVERAGE_KEYS.spouse;
const DAVAN = makeCaHealthCoverageDependentKey("davan-tarvesh");
const SELA = makeCaHealthCoverageUnclaimedKey("sela-tarvesh");
const NURSERY_W2 = makeW2FactKey("delta-bloom");
const FREIGHT_W2 = makeW2FactKey("capitol-freight");
const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;
const valueOf = <T>(key: string) => factOf(key).value as T;

function factsWith(
  replace: Record<string, unknown> = {},
  drop: string[] = [],
  add: TaxFactRow[] = [],
): TaxFactRow[] {
  return [
    ...base.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const added = (key: string, value: unknown, category = "health_coverage"): TaxFactRow => ({
  ...factOf(FULL_YEAR),
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[] = base.facts, extra: AIDecisionRow[] = [], scenario = base) {
  const result = evaluateScenario({
    filing: { id: "form-3853-test", taxYear: scenario.taxYear },
    facts,
    decisions: [
      ...scenario.decisions.filter(
        (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
      ),
      ...extra,
    ],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const pending = () => {
    const { pendingDecisions, pendingFacts } = pendingInputs(result);
    return [...pendingDecisions, ...pendingFacts];
  };
  return { files, value, gap, pending };
}

const ftb = (run: ReturnType<typeof evaluate>, id: string) => run.value("form-3853", id);
const ca540 = (run: ReturnType<typeof evaluate>, id: string) => run.value("form-540", id);

/* Every member covered all year but Davan, uninsured all year. */
const onlyDavanUninsured = (): Record<string, unknown> => ({
  [SPOUSE]: { coveredMonths: ALL_YEAR },
  [makeCaHealthCoverageDependentKey("mira-tarvesh")]: {
    coveredMonths: ALL_YEAR,
    requiredToFile: false,
  },
  [SELA]: {
    ...valueOf<CaHealthCoverageFactValue>(SELA),
    coveredMonths: ALL_YEAR,
    affordabilityTests: [],
  },
});

describe("FTB 3853 who files", () => {
  it("files when the full-year coverage box is not checked", () => {
    expect(evaluate().files("form-3853")).toBe(true);
  });

  it("does not file with full-year coverage", () => {
    expect(evaluate(factsWith({ [FULL_YEAR]: true })).files("form-3853")).toBe(false);
  });

  it("does not file when someone can claim the taxpayer as a dependent", () => {
    const run = evaluate(factsWith({ [CA_HEALTH_COVERAGE_KEYS.claimableAsDependent]: true }));
    expect(run.files("form-3853")).toBe(false);
    expect(ca540(run, "line.92_isr_penalty")).toBeUndefined();
  });

  it("does not file without Form 540; an explicit decision false wins", () => {
    expect(
      evaluate(base.facts, [decision("decisions.scope.must_file_ca_540", false)]).files(
        "form-3853",
      ),
    ).toBe(false);
    expect(
      evaluate(base.facts, [decision("decisions.scope.must_file_3853", false)]).files("form-3853"),
    ).toBe(false);
  });
});

describe("with no FTB 3853, Form 540 is unchanged", () => {
  it("ottilie (full-year coverage): lines 92 and 96 are blank, line 114 is line 100", () => {
    const run = evaluate(ottilieScenario.facts, [], ottilieScenario);
    expect(run.files("form-3853")).toBe(false);
    expect(ca540(run, "line.92_isr_penalty")).toBeUndefined();
    expect(ca540(run, "line.96_isr_penalty_balance")).toBeUndefined();
    expect(ca540(run, "line.114_total_amount_due")).toBe(ca540(run, "line.100_tax_due"));
  });
});

describe("Form 540 receives the penalty", () => {
  it("line 92 is Part IV line 1; line 96 is line 92 less line 93; line 114 adds it", () => {
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const run = evaluate(factsWith({ [NURSERY_W2]: { ...nursery, box17: 0 } }));
    expect(ftb(run, PENALTY)).toBe(1_173);
    expect(ca540(run, "line.92_isr_penalty")).toBe(1_173);
    expect(ca540(run, "line.93_payments_balance")).toBe(200);
    expect(ca540(run, "line.95_payments_after_isr_penalty")).toBe(0);
    expect(ca540(run, "line.96_isr_penalty_balance")).toBe(1_173 - 200);
    expect(ca540(run, "line.114_total_amount_due")).toBe(973 + 1_279);
  });

  it("with payments above the penalty, line 96 is blank and line 95 is the rest", () => {
    const run = evaluate();
    expect(ca540(run, "line.92_isr_penalty")).toBe(1_173);
    expect(ca540(run, "line.95_payments_after_isr_penalty")).toBe(1_200 - 1_173);
    expect(ca540(run, "line.96_isr_penalty_balance")).toBeUndefined();
    expect(ca540(run, "line.114_total_amount_due")).toBe(1_279 - 27);
  });
});

describe("the penalty paths", () => {
  it("Davan alone, X all year and 18 in June: Worksheet A counts him half until July", () => {
    // Line 5: 475 × 6, 950 × 6; Step 4 line 5: 920; Worksheet B: (920 × 6 + 950 × 6) / 12; bronze 377 × 12.
    const run = evaluate(factsWith(onlyDavanUninsured()));
    expect(ftb(run, PENALTY)).toBe(935);
  });

  it("the MAGI of a person they can claim but do not prints in Part I and is not counted (Step 3 question 4)", () => {
    // Step 3 adds only the claimed dependents' MAGI: 110,400, not 134,400 with Sela's 24,000.
    const run = evaluate();
    expect(ftb(run, "0.part1.6_modified_agi")).toBe(24_000);
    expect(ftb(run, PENALTY)).toBe(1_173);
    const sela = valueOf<CaHealthCoverageFactValue>(SELA);
    const richer = evaluate(factsWith({ [SELA]: { ...sela, magi: 90_000 } }));
    expect(ftb(richer, PENALTY)).toBe(1_173);
    expect(ftb(richer, "1.part3.6_first_code_jul")).toBe("A");
  });

  it("a claimed dependent who must file: the MAGI counts in the household income", () => {
    const mira = makeCaHealthCoverageDependentKey("mira-tarvesh");
    const value = valueOf<CaHealthCoverageFactValue>(mira);
    const run = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [mira]: { ...value, requiredToFile: true, magi: 24_000 },
      }),
    );
    // 134,400 − 73,595 = 60,805 × 2.5% = 1,520 each month.
    expect(ftb(run, PENALTY)).toBe(1_520);
  });

  it("Marketplace worksheet line 3: an unclaimed person's social security does not count, a claimed dependent's does", () => {
    const sela = valueOf<CaHealthCoverageFactValue>(SELA);
    const mira = makeCaHealthCoverageDependentKey("mira-tarvesh");
    const miraValue = valueOf<CaHealthCoverageFactValue>(mira);
    const marketplace: CaHealthCoverageFactValue = {
      ...sela,
      affordabilityTests: [
        {
          kind: "marketplace",
          months: [7, 8, 9, 10, 11, 12],
          bronzeMonthlyPremium: 1_000,
          slcspMonthlyPremium: 1_000,
        },
      ],
    };
    const code = (replace: Record<string, unknown>) =>
      ftb(evaluate(factsWith({ [SELA]: marketplace, ...replace })), "1.part3.6_first_code_jul");
    const benefits = 50_000;
    // Without benefits the required contribution is under 7.28% of the household income: X, not A.
    expect(code({})).toBe("X");
    expect(code({})).toBe(code({ [SELA]: { ...marketplace, nontaxableSocialSecurity: benefits } }));
    expect(
      code({
        [mira]: { ...miraValue, requiredToFile: true, magi: 0, nontaxableSocialSecurity: benefits },
      }),
    ).not.toBe(code({ [mira]: { ...miraValue, requiredToFile: true, magi: 0 } }));
  });

  it("everyone uninsured all year with no one turning 18: Step 2 and the household bronze amount", () => {
    const none: CaHealthCoverageFactValue = { coveredMonths: [], requiredToFile: false };
    const davanDependent = valueOf<object>(makeDependentFactKey("davan-tarvesh"));
    const run = evaluate(
      factsWith(
        {
          [CA_HEALTH_COVERAGE_KEYS.taxpayer]: { coveredMonths: [] },
          [SPOUSE]: { coveredMonths: [] },
          [makeCaHealthCoverageDependentKey("mira-tarvesh")]: none,
          [DAVAN]: none,
          [makeDependentFactKey("davan-tarvesh")]: { ...davanDependent, dob: "06/15/2006" },
        },
        [
          makeDependentFactKey("pell-tarvesh"),
          makeCaHealthCoverageDependentKey("pell-tarvesh"),
          SELA,
        ],
      ),
    );
    // CA AGI 110,400 less the 2-dependent threshold 73,595: 36,805 × 2.5% = 920; flat 3 adults + 1 child → 2,850.
    expect(ftb(run, PENALTY)).toBe(2_850);
    expect(ftb(run, "1.part3.1_full_year_code")).toBe("X");
  });

  it("a household at or under the gross income threshold checks Part II and owes nothing", () => {
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const freight = valueOf<W2FactValue>(FREIGHT_W2);
    const low = { box1: 20_000, box3: 20_000, box5: 20_000, box16: 20_000 };
    const run = evaluate(
      factsWith({ [NURSERY_W2]: { ...nursery, ...low }, [FREIGHT_W2]: { ...freight, ...low } }, [
        SELA,
      ]),
    );
    expect(ftb(run, PART_II)).toBe(true);
    expect(ftb(run, PENALTY)).toBeUndefined();
    expect(ftb(run, "1.part3.2_first_code_oct")).toBeUndefined();
    expect(ftb(run, "1.part3.1_first_name")).toBeUndefined();
    expect(ca540(run, "line.92_isr_penalty")).toBeUndefined();
  });

  it("with Part II checked, Part I still lists the household and the joint MAGI", () => {
    // The form's Part I: "List all members of your applicable household"; only Part III is skipped.
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const freight = valueOf<W2FactValue>(FREIGHT_W2);
    const low = { box1: 20_000, box3: 20_000, box5: 20_000, box16: 20_000 };
    const run = evaluate(
      factsWith({ [NURSERY_W2]: { ...nursery, ...low }, [FREIGHT_W2]: { ...freight, ...low } }, [
        SELA,
      ]),
    );
    expect(ftb(run, PART_II)).toBe(true);
    expect(ftb(run, "0.part1.1_first_name")).toBeTypeOf("string");
    expect(ftb(run, "0.part1.1_first_name")).toBe(ftb(evaluate(), "0.part1.1_first_name"));
    expect(ftb(run, "0.part1.1_modified_agi")).toBeGreaterThan(0);
    expect(ftb(run, "0.part1.1_modified_agi")).toBe(ca540(run, "line.17_ca_agi"));
    expect(ftb(run, "0.part1.2_modified_agi")).toBeUndefined();
    expect(ftb(run, "0.part1.1_ecn_1")).toBeDefined();
  });

  it("no X in any month: the form files with Part III and no penalty", () => {
    const run = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [DAVAN]: {
          coveredMonths: [],
          exemptions: [{ code: "H", months: ALL_YEAR }],
          requiredToFile: false,
        },
      }),
    );
    expect(ftb(run, "1.part3.4_full_year_code")).toBe("H");
    expect(ftb(run, PENALTY)).toBeUndefined();
  });
});

describe("what FTB 3853 asks", () => {
  it("asks each member's coverage, Step 1 question 1 and the salary reduction premiums", () => {
    const run = evaluate(
      factsWith({}, [
        SPOUSE,
        CA_HEALTH_COVERAGE_KEYS.claimableAsDependent,
        CA_HEALTH_COVERAGE_KEYS.salaryReductionPremiums,
      ]),
    );
    expect(run.pending()).toEqual(
      expect.arrayContaining([
        SPOUSE,
        CA_HEALTH_COVERAGE_KEYS.claimableAsDependent,
        CA_HEALTH_COVERAGE_KEYS.salaryReductionPremiums,
      ]),
    );
    expect(ftb(run, PENALTY)).toBeUndefined();
  });

  it("asks the 2024 months for a short gap from January, and the MAGI of a member who files", () => {
    const sela = valueOf<CaHealthCoverageFactValue>(SELA);
    const { magi: _magi, ...noMagi } = sela;
    const run = evaluate(
      factsWith({ [SPOUSE]: { coveredMonths: [3, 4, 5, 6, 7, 8, 9] }, [SELA]: noMagi }),
    );
    expect(run.pending()).toEqual(expect.arrayContaining([SPOUSE, SELA]));
    const answered = evaluate(
      factsWith({
        [SPOUSE]: { coveredMonths: [3, 4, 5, 6, 7, 8, 9], uncoveredMonthsBefore2025: 2 },
      }),
    );
    expect(answered.pending()).not.toContain(SPOUSE);
    // December 2024 + November 2024 + January, February: 4 months, not a short gap.
    expect(ftb(answered, "1.part3.2_first_code_jan")).toBe("X");
  });

  it("asks gross income when the household income holds a claimed dependent's own MAGI and the wages are low", () => {
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const freight = valueOf<W2FactValue>(FREIGHT_W2);
    const mira = makeCaHealthCoverageDependentKey("mira-tarvesh");
    const low = { box1: 30_000, box3: 30_000, box5: 30_000, box16: 30_000 };
    const lowWages = {
      [NURSERY_W2]: { ...nursery, ...low },
      [FREIGHT_W2]: { ...freight, ...low },
    };
    // Sela's MAGI is not counted (Step 3 question 4), so it does not raise the question.
    expect(evaluate(factsWith(lowWages)).pending()).not.toContain(
      CA_HEALTH_COVERAGE_KEYS.grossIncome,
    );
    const miraValue = valueOf<CaHealthCoverageFactValue>(mira);
    const facts = factsWith({
      ...lowWages,
      [mira]: { ...miraValue, requiredToFile: true, magi: 24_000 },
    });
    const run = evaluate(facts);
    expect(run.pending()).toContain(CA_HEALTH_COVERAGE_KEYS.grossIncome);
    // 60,000 + Mira's 24,000 = 84,000, over 73,595; gross income 60,000 is under it.
    const answered = evaluate([...facts, added(CA_HEALTH_COVERAGE_KEYS.grossIncome, 60_000)]);
    expect(ftb(answered, PART_II)).toBe(true);
    expect(ftb(answered, PENALTY)).toBeUndefined();
  });

  it("asks gross income when an elected FTB 3803 child has taxable investment income over 1,350 (3853-F2)", () => {
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const freight = valueOf<W2FactValue>(FREIGHT_W2);
    // MFJ under 65 with 2+ dependents: gross income threshold is $73,595. Parents' wages = $72,000.
    const lowWages = {
      [NURSERY_W2]: { ...nursery, box1: 48_000, box3: 48_000, box5: 48_000, box16: 48_000 },
      [FREIGHT_W2]: { ...freight, box1: 24_000, box3: 24_000, box5: 24_000, box16: 24_000 },
    };
    const miraIncome: ChildInvestmentIncomeFactValue = {
      taxableInterest: 2_000,
      hadOtherIncome: false,
      californiaEstimatedTaxPaid: false,
    };
    const facts = factsWith(
      { ...onlyDavanUninsured(), ...lowWages },
      [],
      [added(makeChildInvestmentIncomeFactKey("mira-tarvesh"), miraIncome, "dependents")],
    );
    const elect3803 = [decision("decisions.scope.must_file_3803", true)];
    // Household income is 72,000 + 2,000 = 74,000 (> 73,595), while parents' gross income is 72,000.
    const waiting = evaluate(facts, elect3803);
    expect(waiting.pending()).toContain(CA_HEALTH_COVERAGE_KEYS.grossIncome);
    expect(ftb(waiting, PART_II)).toBeUndefined();
    expect(ftb(waiting, PENALTY)).toBeUndefined();

    const answered = evaluate(
      [...facts, added(CA_HEALTH_COVERAGE_KEYS.grossIncome, 72_000)],
      elect3803,
    );
    expect(ftb(answered, PART_II)).toBe(true);
    expect(ftb(answered, PENALTY)).toBeUndefined();
  });

  it("asks gross income for a stated Schedule CA line 2b subtraction or K-1 line 2a tax-exempt interest (3853-F4)", () => {
    const nursery = valueOf<W2FactValue>(NURSERY_W2);
    const freight = valueOf<W2FactValue>(FREIGHT_W2);
    const lowWages = {
      [NURSERY_W2]: { ...nursery, box1: 30_000, box3: 30_000, box5: 30_000, box16: 30_000 },
      [FREIGHT_W2]: { ...freight, box1: 30_000, box3: 30_000, box5: 30_000, box16: 30_000 },
    };
    const sub2b = added(caScheduleCaSubtractionKey("2b"), 20_000, "state_local_tax");
    expect(evaluate(factsWith(lowWages, [], [sub2b])).pending()).toContain(
      CA_HEALTH_COVERAGE_KEYS.grossIncome,
    );

    const k1Muni = added(
      makePartnershipK1FactKey("bond-lp"),
      {
        form: "1065",
        entityName: "Bond LP",
        entityEin: "12-3456789",
        boxes: [{ box: "18", code: "A", amount: 20_000 }],
      },
      K1_CATEGORY,
    );
    expect(evaluate(factsWith(lowWages, [], [k1Muni])).pending()).toContain(
      CA_HEALTH_COVERAGE_KEYS.grossIncome,
    );
  });

  it("asks uncoveredMonthsBefore2025 when code A trims a January open run to 3 months or less (3853-F14)", () => {
    const davanOffers: CaHealthCoverageFactValue = {
      coveredMonths: [],
      requiredToFile: false,
      affordabilityTests: [
        // Affordable Jan–Feb ($200/mo -> $2,400/yr <= 7.28% of 112,800)
        { kind: "employer", months: [1, 2], contribution: 400 },
        // Unaffordable Mar–Dec ($1,000/mo -> $12,000/yr > 7.28% of 112,800 -> code A)
        { kind: "employer", months: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], contribution: 10_000 },
      ],
    };
    const waiting = evaluate(factsWith({ ...onlyDavanUninsured(), [DAVAN]: davanOffers }));
    expect(waiting.pending()).toContain(DAVAN);
    expect(ftb(waiting, PENALTY)).toBeUndefined();

    // Uncovered Nov–Dec 2024 + Jan–Feb 2025 = 4 months (not a short gap): Jan–Feb are X, Mar–Dec are A.
    const answered = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [DAVAN]: { ...davanOffers, uncoveredMonthsBefore2025: 2 },
      }),
    );
    expect(answered.pending()).not.toContain(DAVAN);
    expect(ftb(answered, "1.part3.4_first_code_jan")).toBe("X");
    expect(ftb(answered, "1.part3.4_first_code_feb")).toBe("X");
    expect(ftb(answered, "1.part3.4_first_code_mar")).toBe("A");
    expect(ftb(answered, PENALTY)).toBeGreaterThan(0);
  });

  it("requires an ECN for Marketplace exemptions K, L, and M before entering Part III or clearing the penalty (3853-F15)", () => {
    for (const code of ["K", "L", "M"] as const) {
      const noEcn = evaluate(
        factsWith({
          ...onlyDavanUninsured(),
          [DAVAN]: {
            coveredMonths: [],
            exemptions: [{ code, months: ALL_YEAR }],
            requiredToFile: false,
          },
        }),
      );
      expect(noEcn.pending()).toContain(DAVAN);
      expect(ftb(noEcn, "0.part1.4_ecn_1")).toBeUndefined();
      expect(ftb(noEcn, "1.part3.4_full_year_code")).toBeUndefined();
      expect(ftb(noEcn, PENALTY)).toBeUndefined();
      expect(ca540(noEcn, "line.92_isr_penalty")).toBeUndefined();
    }

    // Blank/whitespace ECNs do not satisfy the requirement.
    const blankEcn = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [DAVAN]: {
          coveredMonths: [],
          exemptions: [{ code: "K", months: ALL_YEAR }],
          ecns: ["   "],
          requiredToFile: false,
        },
      }),
    );
    expect(blankEcn.pending()).toContain(DAVAN);
    expect(ftb(blankEcn, "0.part1.4_ecn_1")).toBeUndefined();

    // "pending" satisfies the ECN requirement.
    const pendingEcn = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [DAVAN]: {
          coveredMonths: [],
          exemptions: [{ code: "L", months: ALL_YEAR }],
          ecns: ["pending"],
          requiredToFile: false,
        },
      }),
    );
    expect(pendingEcn.pending()).not.toContain(DAVAN);
    expect(ftb(pendingEcn, "0.part1.4_ecn_1")).toBe("pending");
    expect(ftb(pendingEcn, "1.part3.4_full_year_code")).toBe("L");
    expect(ftb(pendingEcn, PENALTY)).toBeUndefined();
  });
});

describe("California tax-exempt interest (Step 3 question 2, 3853-F4)", () => {
  it("computes Step 3 question 2 from Schedule CA lines 2a and 2b columns B and C", () => {
    const muni = added(
      makeInterestFactKey("muni-fund"),
      { payerName: "Golden Bond Fund", box8: 900 },
      "investment_income",
    );
    // CA municipal bond: 1040 line 2a = 900, Schedule CA 2b col C = 0 -> MAGI adds 900.
    const caMuni = evaluate(
      factsWith(
        onlyDavanUninsured(),
        [],
        [
          muni,
          added(
            caScheduleCaAdditionKey("2b"),
            { amount: 0, taxExemptInterest: 900 },
            "state_local_tax",
          ),
        ],
      ),
    );
    expect(caMuni.gap("form-3853", "0.part1.1_modified_agi")).toBe(false);
    expect(ftb(caMuni, "0.part1.1_modified_agi")).toBe(110_400 + 900);
    // (111,300 - 73,595) * 2.5% = 943; Worksheet B: (943 * 6 + 950 * 6) / 12 = 947.
    expect(ftb(caMuni, PENALTY)).toBe(947);
    expect(ca540(caMuni, "line.92_isr_penalty")).toBe(947);

    // Non-CA municipal bond taxed by CA: Schedule CA 2b col C = 900 -> CA AGI rises by 900, CA tax-exempt = 0.
    const nonCaMuni = evaluate(
      factsWith(
        onlyDavanUninsured(),
        [],
        [
          muni,
          added(
            caScheduleCaAdditionKey("2b"),
            { amount: 900, taxExemptInterest: 900 },
            "state_local_tax",
          ),
        ],
      ),
    );
    expect(ca540(nonCaMuni, "line.17_ca_agi")).toBe(110_400 + 900);
    expect(ftb(nonCaMuni, "0.part1.1_modified_agi")).toBe(110_400 + 900);
    expect(ftb(nonCaMuni, PENALTY)).toBe(947);

    // Stated Schedule CA line 2b col B subtraction (e.g. K-1 Treasury interest): CA AGI drops by 20,000, Step 3 adds 20,000 back.
    const treasurySub = evaluate(
      factsWith(
        onlyDavanUninsured(),
        [],
        [added(caScheduleCaSubtractionKey("2b"), 20_000, "state_local_tax")],
      ),
    );
    expect(ca540(treasurySub, "line.17_ca_agi")).toBe(110_400 - 20_000);
    expect(ftb(treasurySub, "0.part1.1_modified_agi")).toBe(110_400);
    expect(ftb(treasurySub, PENALTY)).toBe(935);
  });

  it("waits when a 1099-INT waits for its exchange rate and falls back to 1040 line 2a without Schedule CA", () => {
    const foreignInt = added(
      makeInterestFactKey("foreign-bond"),
      {
        payerName: "Euro Bond",
        box3: 500,
        box6: 50,
        foreignCurrency: { currency: "EUR" },
      },
      "investment_income",
    );
    const waiting = evaluate(factsWith(onlyDavanUninsured(), [], [foreignInt]));
    expect(ftb(waiting, "0.part1.1_modified_agi")).toBeUndefined();
    expect(ftb(waiting, PENALTY)).toBeUndefined();

    const muni = added(
      makeInterestFactKey("muni-fund"),
      { payerName: "Golden Bond Fund", box8: 900 },
      "investment_income",
    );
    const noSchedCa = evaluate(factsWith(onlyDavanUninsured(), [], [muni]), [
      decision("decisions.scope.must_file_schedule_ca", false),
    ]);
    expect(ftb(noSchedCa, "0.part1.1_modified_agi")).toBe(110_400 + 900);
  });
});

describe("adoption/death exemptions and affordability priority (3853-F6, 3853-F7)", () => {
  it("derives code J from a 2025 death date and code I from a 2025 adoption placement date (3853-F6)", () => {
    const davanDep = valueOf<DependentFactValue>(makeDependentFactKey("davan-tarvesh"));
    // Spouse died March 15, 2025 (covered Jan–Feb only); Davan adopted Sept 10, 2025 (covered Oct–Dec only).
    const run = evaluate(
      factsWith(
        {
          ...onlyDavanUninsured(),
          [SPOUSE]: { coveredMonths: [1, 2] },
          [makeDependentFactKey("davan-tarvesh")]: { ...davanDep, placedWithYou: "09/10/2025" },
          [DAVAN]: { coveredMonths: [10, 11, 12], requiredToFile: false },
        },
        [],
        [added(DATE_OF_DEATH_KEYS.spouse, "03/15/2025", "identity")],
      ),
    );
    expect(ftb(run, "1.part3.2_first_code_feb")).toBe("Z");
    expect(ftb(run, "1.part3.2_first_code_mar")).toBe("J");
    expect(ftb(run, "1.part3.2_first_code_dec")).toBe("J");
    expect(ftb(run, "1.part3.4_first_code_jan")).toBe("I");
    expect(ftb(run, "1.part3.4_first_code_sep")).toBe("I");
    expect(ftb(run, "1.part3.4_first_code_oct")).toBe("Z");
    expect(ftb(run, PENALTY)).toBeUndefined();
  });

  it("prioritizes employer affordability over Marketplace affordability for overlapping months (3853-F7)", () => {
    /*
     * Household income + salaryReduction = 110,400 + 2,400 = 112,800 -> 7.28% threshold = 8,211.84.
     * Marketplace test (listed first): unaffordable ($1,200/mo bronze, $0 SLCSP -> $14,400/yr > 8,211.84).
     * Employer test (listed second): affordable ($2,400/yr <= 8,211.84).
     */
    const run = evaluate(
      factsWith({
        ...onlyDavanUninsured(),
        [DAVAN]: {
          coveredMonths: [],
          requiredToFile: false,
          affordabilityTests: [
            {
              kind: "marketplace",
              months: ALL_YEAR,
              bronzeMonthlyPremium: 1_200,
              slcspMonthlyPremium: 0,
            },
            { kind: "employer", months: ALL_YEAR, contribution: 2_400 },
          ],
        },
      }),
    );
    expect(ftb(run, "1.part3.4_full_year_code")).toBe("X");
    expect(ftb(run, PENALTY)).toBe(935);
  });
});

describe("the gaps", () => {
  it("a married filer filing separately: the penalty is unsupported", () => {
    const run = evaluate(base.facts, [
      decision("decisions.scope.filing_status", "married_filing_separately"),
    ]);
    expect(run.gap("form-3853", PENALTY)).toBe(true);
  });

  it("a fourth ECN goes on a statement: ECN 3 is unsupported", () => {
    const mira = makeCaHealthCoverageDependentKey("mira-tarvesh");
    const value = valueOf<CaHealthCoverageFactValue>(mira);
    const run = evaluate(factsWith({ [mira]: { ...value, ecns: [...value.ecns!, "KH11111"] } }));
    expect(run.gap("form-3853", "0.part1.3_ecn_3")).toBe(true);
    expect(ftb(run, "0.part1.3_ecn_2")).toBe("MP31956");
  });
});
