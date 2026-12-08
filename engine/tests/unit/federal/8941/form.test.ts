/*
 * Form 8941 on a whole return: who files, each line, the gaps, the premiums
 * deduction (Schedule C line 14, Schedule F line 15), Form 3800 line 4h and
 * Schedule CA line 3 column B. The synthetic jaim (both phaseouts, a K-1) and
 * kenly (no phaseout, California) are the bases; daise's ranch is the farm,
 * and sulin is the synthetic farm with the credit.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  SMALL_EMPLOYER_HEALTH_CREDIT_KEY,
  makeBusinessFactKey,
  makeDisabledAccessFactKey,
  makeFarmFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type FarmFactValue,
  type SmallEmployerHealthCreditFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalog, getFormSpec } from "../../../../src/registry.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { FARM_ID, ranch } from "../../../scenarios/synthetic/daise/facts.js";
import { daiseScenario as daise } from "../../../scenarios/synthetic/daise/index.js";
import {
  COMPANY_KEY,
  NURSERY_ID,
  company,
  healthCredit,
  nurseryK1,
} from "../../../scenarios/synthetic/jaim/facts.js";
import { jaimScenario as jaim } from "../../../scenarios/synthetic/jaim/index.js";
import { kenlyScenario as kenly } from "../../../scenarios/synthetic/kenly/index.js";
import { sulinScenario as sulin } from "../../../scenarios/synthetic/sulin/index.js";
import type { Scenario } from "../../../types.js";

const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(base: Scenario, changes: Record<string, unknown>, extra: TaxFactRow[] = []) {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(
  base: Scenario,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-8941-test", taxYear: base.taxYear },
    facts,
    decisions,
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
  const line = (id: string) => value("form-8941", id);
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  const copyCount = (formId: string) => {
    const spec = getFormSpec(formId);
    return Math.max(1, spec.copies?.count(result.filingInfo) ?? 1);
  };
  const copyField = (formId: string, copyIndex: number, id: string) => {
    const spec = getFormSpec(formId);
    const selected = spec.copies
      ? spec.copies.select(result.filingInfo, copyIndex)
      : result.filingInfo;
    const copyForm = evaluateForm(formId, { ...result.ctx, filingInfo: selected }, catalog);
    return copyForm.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  };
  const copyValue = (formId: string, copyIndex: number, id: string) => {
    const found = copyField(formId, copyIndex, id);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, line, missing, copyCount, copyField, copyValue };
}

const LINES = {
  aYes: "0.header.a_shop_marketplace_premiums_yes",
  aNo: "0.header.a_shop_marketplace_premiums_no",
  cYes: "0.header.c_prior_credit_claimed_yes",
  cNo: "0.header.c_prior_credit_claimed_no",
  l1: "0.line.1_number_of_employees",
  l2: "0.line.2_full_time_equivalent_employees",
  l3: "0.line.3_average_annual_wages",
  l9: "0.line.9_wage_phaseout_amount",
  l12: "0.line.12_smaller_of_9_or_11",
  l13: "0.line.13_employees_with_premiums_paid",
  l15: "0.line.15_credit_from_pass_through_entities",
  l16: "0.line.16_add_lines_12_and_15",
  l17: "0.line.17_allocated_to_patrons_or_beneficiaries",
  l20: "0.line.20_smaller_of_16_or_19",
};
const COL_E = "3.part3.4h_form_8941_col_e";
const LINE_14 = "0.line.14";
const CA_LINE_3_B = "0.line.b3_subtractions";
const STATED_LINE_14 = company.expenses!.employeeBenefitPrograms!;

const credit = (value: Partial<SmallEmployerHealthCreditFactValue>) => ({
  [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: { ...healthCredit, ...value },
});

describe("the jaim return: both phaseouts and a K-1", () => {
  const out = evaluate(jaim, jaim.facts);

  it("fills the header and lines 1 to 16", () => {
    expect(out.files("form-8941")).toBe(true);
    expect(out.line(LINES.aYes)).toBe(true);
    expect(out.line(LINES.aNo)).toBe(false);
    expect(out.line(LINES.cNo)).toBe(true);
    expect(out.line(LINES.cYes)).toBe(false);
    expect(out.line("0.header.a_marketplace_identifier")).toBe("TX-SHOP-48453-0192");
    expect(out.line("0.header.b_employment_tax_ein")).toBe("00-0008941");
    expect(out.line(LINES.l1)).toBe(14);
    expect(out.line(LINES.l2)).toBe(12);
    expect(out.line(LINES.l3)).toBe(37_000);
    expect(out.line(LINES.l12)).toBe(19_711);
    expect(out.line(LINES.l15)).toBe(1_850);
    expect(out.line(LINES.l16)).toBe(21_561);
    expect(out.missing("form-8941")).toEqual([]);
  });

  it("an individual leaves lines 17 to 20 blank", () => {
    expect(out.line(LINES.l17)).toBeUndefined();
    expect(out.line(LINES.l20)).toBeUndefined();
  });

  it("Schedule C line 14 is the stated premiums less line 12 (line-14::b01)", () => {
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14 - 19_711);
  });

  it("Form 3800 line 4h takes line 12 and the K-1, the total of line 16", () => {
    expect(out.value("form-3800", COL_E)).toBe(21_561);
    expect(out.value("schedule-3", "0.line.6a")).toBe(21_561);
  });
});

describe("who files", () => {
  it("no fact and no K-1 credit: no Form 8941, and Schedule C line 14 as stated", () => {
    const nursery = makePartnershipK1FactKey(NURSERY_ID);
    const k1 = { ...nurseryK1, boxes: nurseryK1.boxes.filter((box) => box.code !== "BA") };
    const out = evaluate(
      jaim,
      factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: undefined, [nursery]: k1 }),
    );
    expect(out.files("form-8941")).toBe(false);
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
    expect(out.files("form-3800")).toBe(false);
  });

  it("a K-1 credit alone files no Form 8941 and goes to Form 3800 line 4h (general-instructions::b02)", () => {
    const out = evaluate(jaim, factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: undefined }));
    expect(out.files("form-8941")).toBe(false);
    expect(out.value("form-3800", COL_E)).toBe(1_850);
  });

  it("line A No: Stop, no credit, and no lowered deduction", () => {
    const out = evaluate(jaim, factsWith(jaim, credit({ shopCoverage: false })));
    expect(out.files("form-8941")).toBe(false);
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
    expect(out.value("form-3800", COL_E)).toBe(1_850);
  });

  it("line C Yes: the 2-year credit period is over, no credit and no lowered deduction", () => {
    const out = evaluate(jaim, factsWith(jaim, credit({ creditClaimedBefore2024: true })));
    expect(out.files("form-8941")).toBe(false);
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
  });

  it("the decision true with line A No prints the box and leaves lines 1 to 14 blank", () => {
    const decisions = [...jaim.decisions, decision(jaim, "decisions.scope.must_file_8941", true)];
    const out = evaluate(jaim, factsWith(jaim, credit({ shopCoverage: false })), decisions);
    expect(out.files("form-8941")).toBe(true);
    expect(out.line(LINES.aNo)).toBe(true);
    expect(out.line(LINES.cYes)).toBeUndefined();
    expect(out.line(LINES.l1)).toBeUndefined();
    expect(out.line(LINES.l16)).toBe(1_850);
  });

  it("the decision false with a claimed credit is a gap on line 4h, never a lost deduction and credit", () => {
    const decisions = [...jaim.decisions, decision(jaim, "decisions.scope.must_file_8941", false)];
    const out = evaluate(jaim, jaim.facts, decisions);
    expect(out.files("form-8941")).toBe(false);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("a malformed fact files the form and lists the fact", () => {
    const out = evaluate(
      jaim,
      factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: { activityKey: COMPANY_KEY } }),
    );
    expect(out.files("form-8941")).toBe(true);
    expect(out.missing("form-8941")).toEqual([SMALL_EMPLOYER_HEALTH_CREDIT_KEY]);
  });
});

describe("gaps and answers", () => {
  it("an activity that is not on the return is a gap on the lines and on line 4h", () => {
    const out = evaluate(jaim, factsWith(jaim, credit({ activityKey: "business.missing" })));
    expect(isGap(out.field("form-8941", LINES.l12))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
  });

  it("a credit above the stated line 14 is a gap", () => {
    const small = {
      ...company,
      expenses: { ...company.expenses, employeeBenefitPrograms: 10_000 },
    };
    const out = evaluate(jaim, factsWith(jaim, { [COMPANY_KEY]: small }));
    expect(isGap(out.field("form-8941", LINES.l12))).toBe(true);
    expect(out.value("schedule-c", LINE_14)).toBe(10_000);
  });

  it("a business the owner did not materially participate in is a passive gap on line 4h", () => {
    const passive = { ...company, materiallyParticipated: false };
    const out = evaluate(jaim, factsWith(jaim, { [COMPANY_KEY]: passive }));
    expect(out.line(LINES.l12)).toBe(19_711);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("an unknown material participation waits on the business", () => {
    const { materiallyParticipated: _, ...unknown } = company;
    const out = evaluate(jaim, factsWith(jaim, { [COMPANY_KEY]: unknown }));
    expect(out.missing("form-3800")).toContain(COMPANY_KEY);
  });

  it("a state subsidy paid to the insurer is in line 4 and in line 10 (employer-premiums-paid::b01, state-premium-subsidy-and-tax::b01)", () => {
    /* Two part-time employees, 900 hours each: the employer pays $2,500 of a $5,000 premium for each, the state pays the insurer $400 for each. */
    const partTime = (name: string) => ({
      name,
      hoursOfService: 900,
      wages: 12_000,
      coverage: [
        {
          tier: "employee_only" as const,
          employerPremiumsPaid: 2_500,
          stateSubsidyPaidToInsurer: 400,
          annualPremium: 5_000,
        },
      ],
    });
    const out = evaluate(
      jaim,
      factsWith(
        jaim,
        credit({
          employees: [partTime("Ada"), partTime("Bo")],
          averagePremium: { employeeOnly: 6_000, family: 18_000 },
          stateSubsidiesAndCredits: 0,
        }),
      ),
    );
    expect(out.line(LINES.l2)).toBe(1);
    expect(out.line("0.line.4_premiums_paid_qualifying_arrangement")).toBe(5_800);
    // Column (c): 2,900 x 6,000 / 5,000 = 3,480 for each employee.
    expect(out.line("0.line.5_premiums_at_average_premium")).toBe(6_960);
    expect(out.line("0.line.10_state_subsidies_and_credits")).toBe(800);
    expect(out.line("0.line.11_subtract_10_from_4")).toBe(5_000);
    expect(out.line(LINES.l12)).toBe(2_900);
  });

  it("25 FTEs: line 3 is skipped, line 12 is 0, lines 13 and 14 are skipped, and no deduction is lowered", () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      name: `Crew ${index + 1}`,
      hoursOfService: 2_080,
      wages: 30_000,
      coverage: [
        { tier: "employee_only" as const, employerPremiumsPaid: 2_000, annualPremium: 4_000 },
      ],
    }));
    const out = evaluate(jaim, factsWith(jaim, credit({ employees: many })));
    expect(out.line(LINES.l2)).toBe(25);
    expect(out.line(LINES.l3)).toBeUndefined();
    expect(out.line(LINES.l12)).toBe(0);
    expect(out.line(LINES.l13)).toBeUndefined();
    expect(out.line(LINES.l16)).toBe(1_850);
    expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
  });
});

describe("the kenly return: no phaseout, California", () => {
  const out = evaluate(kenly, kenly.facts);

  it("lines 8 and 9 equal line 7, and line 6 is line 4", () => {
    expect(out.line("0.line.6_smaller_of_4_or_5")).toBe(31_838);
    expect(out.line(LINES.l9)).toBe(15_919);
    expect(out.line(LINES.l12)).toBe(15_919);
    expect(out.line(LINES.l15)).toBeUndefined();
    expect(out.line(LINES.l16)).toBe(15_919);
  });

  it("California gives the premiums back on Schedule CA line 3 column B (small-employer-health::b01)", () => {
    expect(out.value("schedule-ca", CA_LINE_3_B)).toBe(15_919);
    const none = evaluate(
      kenly,
      factsWith(kenly, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: undefined }),
    );
    expect(none.value("schedule-ca", CA_LINE_3_B)).toBeUndefined();
  });
});

describe("a farm", () => {
  const FARM_KEY = makeFarmFactKey(FARM_ID);
  const farmCredit = {
    ...healthCredit,
    activityKey: FARM_KEY,
    stateSubsidiesAndCredits: 0,
    employees: healthCredit.employees.slice(0, 3),
  };
  const withRanch = (fields: Partial<FarmFactValue>, extra: TaxFactRow[]) =>
    factsWith(daise, { [FARM_KEY]: { ...ranch, ...fields } }, extra);
  const healthRow = (value: unknown): TaxFactRow => ({
    ...daise.facts[0]!,
    id: "f-health",
    category: "self_employment",
    key: SMALL_EMPLOYER_HEALTH_CREDIT_KEY,
    value,
  });
  const benefits = { ...ranch.expenses, employeeBenefitPrograms: 40_000 };

  it("Schedule F line 15 is the stated benefits less line 12 (irs-1040sf-inst-2025::sec::line-15::b01)", () => {
    const out = evaluate(daise, withRanch({ expenses: benefits }, [healthRow(farmCredit)]));
    const line12 = out.line(LINES.l12) as number;
    expect(line12).toBeGreaterThan(0);
    expect(out.value("schedule-f", "0.line.15_employee_benefit_programs")).toBe(40_000 - line12);
    expect(out.value("form-3800", COL_E)).toBe(line12);
  });

  it("a farm that also states the credit is a gap, and line 15 takes only the stated one", () => {
    const out = evaluate(
      daise,
      withRanch({ expenses: benefits, smallEmployerHealthCredit: 900 }, [healthRow(farmCredit)]),
    );
    expect(isGap(out.field("form-8941", LINES.l12))).toBe(true);
    expect(out.value("schedule-f", "0.line.15_employee_benefit_programs")).toBe(39_100);
  });

  it("sulin: line 15 is $24,800 less line 12, and the stated $24,800 with no credit fact", () => {
    const out = evaluate(sulin, sulin.facts);
    expect(out.line(LINES.l12)).toBe(11_488);
    expect(out.value("schedule-f", "0.line.15_employee_benefit_programs")).toBe(13_312);
    expect(out.value("form-3800", COL_E)).toBe(11_488);
    const none = evaluate(
      sulin,
      factsWith(sulin, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: undefined }),
    );
    expect(none.files("form-8941")).not.toBe(true);
    expect(none.value("schedule-f", "0.line.15_employee_benefit_programs")).toBe(24_800);
  });
});

describe("law-audit Class 1 findings", () => {
  const factRow = (base: Scenario, key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category: "self_employment",
    key,
    value,
  });

  const SECOND_KEY = makeBusinessFactKey("second-biz");
  const secondBiz: BusinessFactValue = {
    ...company,
    name: "Second Venture LLC",
    ein: "00-0008942",
    expenses: { ...company.expenses, employeeBenefitPrograms: 10_000 },
  };

  describe("8941-F1: aggregated multi-business sole proprietor", () => {
    it("prorates Line 12 across each Schedule C's premiums, checks deductionGap per activity, and checks material participation on each activity", () => {
      const bizA: BusinessFactValue = {
        ...company,
        expenses: { ...company.expenses, employeeBenefitPrograms: 8_000 },
      };
      const bizB: BusinessFactValue = {
        ...secondBiz,
        expenses: { ...secondBiz.expenses, employeeBenefitPrograms: 10_000 },
      };
      /*
       * Business A has $8,000 premiums ($4,000 credit); Business B has $10,000 ($5,000 credit).
       * Combined Line 12 = $9,000 > Business A's $8,000 line 14, so single-activity deductionGap would falsely fail.
       */
      const multi = {
        ...healthCredit,
        qualifyingArrangement: true,
        activityKey: COMPANY_KEY,
        stateSubsidiesAndCredits: 0,
        averagePremium: { employeeOnly: 12_000, family: 24_000 },
        employees: [
          {
            name: "Worker A",
            hoursOfService: 2_080,
            wages: 30_000,
            activityKey: COMPANY_KEY,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 8_000,
                annualPremium: 10_000,
              },
            ],
          },
          {
            name: "Worker B",
            hoursOfService: 2_080,
            wages: 30_000,
            activityKey: SECOND_KEY,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 10_000,
                annualPremium: 12_000,
              },
            ],
          },
        ],
      };
      const out = evaluate(
        jaim,
        factsWith(jaim, { [COMPANY_KEY]: bizA, [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: multi }, [
          factRow(jaim, SECOND_KEY, bizB),
        ]),
      );
      expect(out.line(LINES.l12)).toBe(9_000);
      expect(out.copyValue("schedule-c", 0, LINE_14)).toBe(8_000 - 4_000);
      expect(out.copyValue("schedule-c", 1, LINE_14)).toBe(10_000 - 5_000);
      // Form 3800 line 4h receives $9,000 own + $1,850 K-1 = $10,850.
      expect(out.value("form-3800", COL_E)).toBe(10_850);

      // If Business B is passive (materiallyParticipated: false), Form 3800 line 4h must be a passive gap.
      const passiveB = evaluate(
        jaim,
        factsWith(jaim, { [COMPANY_KEY]: bizA, [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: multi }, [
          factRow(jaim, SECOND_KEY, { ...bizB, materiallyParticipated: false }),
        ]),
      );
      expect(isGap(passiveB.field("form-3800", COL_E))).toBe(true);

      // If Business B's materiallyParticipated is unknown, Form 3800 waits on SECOND_KEY.
      const { materiallyParticipated: _, ...unknownBizB } = bizB;
      const unknownB = evaluate(
        jaim,
        factsWith(jaim, { [COMPANY_KEY]: bizA, [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: multi }, [
          factRow(jaim, SECOND_KEY, unknownBizB),
        ]),
      );
      expect(unknownB.missing("form-3800")).toContain(SECOND_KEY);

      // Form 8826 coordination sees each business's own premiums (not 100% on Business A).
      const accessKey = makeDisabledAccessFactKey("biz-a-access");
      const accessRow: TaxFactRow = {
        ...jaim.facts[0]!,
        id: "f-access",
        category: "self_employment",
        key: accessKey,
        value: {
          businessKey: COMPANY_KEY,
          priorYearGrossReceipts: 500_000,
          priorYearFullTimeEmployees: 5,
          expenditures: 2_000,
          deductedOn: "employeeBenefitPrograms",
        },
      };
      // Business A has $10,000 stated employeeBenefitPrograms = $8,000 health premiums + $2,000 disabled access -> no overlap!
      const withAccess = evaluate(
        jaim,
        factsWith(
          jaim,
          {
            [COMPANY_KEY]: {
              ...bizA,
              expenses: { ...bizA.expenses, employeeBenefitPrograms: 10_000 },
            },
            [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: multi,
          },
          [factRow(jaim, SECOND_KEY, bizB), accessRow],
        ),
      );
      expect(isGap(withAccess.field("form-8826", "0.line.6_current_year_credit"))).toBe(false);
    });

    it("prorates Line 12 across a combined Schedule C business and Schedule F farm", () => {
      const FARM_KEY = makeFarmFactKey(FARM_ID);
      const bizA: BusinessFactValue = {
        ...company,
        expenses: { ...company.expenses, employeeBenefitPrograms: 10_000 },
      };
      const farmB: FarmFactValue = {
        ...ranch,
        expenses: { ...ranch.expenses, employeeBenefitPrograms: 10_000 },
      };
      const combined = {
        ...healthCredit,
        qualifyingArrangement: true,
        activityKey: COMPANY_KEY,
        stateSubsidiesAndCredits: 0,
        averagePremium: { employeeOnly: 12_000, family: 24_000 },
        employees: [
          {
            name: "Shop Worker",
            hoursOfService: 2_080,
            wages: 30_000,
            activityKey: COMPANY_KEY,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 10_000,
                annualPremium: 12_000,
              },
            ],
          },
          {
            name: "Farm Worker",
            hoursOfService: 2_080,
            wages: 30_000,
            activityKey: FARM_KEY,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 6_000,
                annualPremium: 10_000,
              },
            ],
          },
        ],
      };
      const out = evaluate(
        jaim,
        factsWith(jaim, { [COMPANY_KEY]: bizA, [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: combined }, [
          factRow(jaim, FARM_KEY, farmB),
        ]),
      );
      expect(out.line(LINES.l12)).toBe(8_000);
      expect(out.value("schedule-c", LINE_14)).toBe(10_000 - 5_000);
      expect(out.value("schedule-f", "0.line.15_employee_benefit_programs")).toBe(10_000 - 3_000);
      expect(out.value("form-3800", COL_E)).toBe(8_000 + 1_850);
    });
  });

  describe("8941-F2: MFJ spousal separate-businesses exception", () => {
    const SPOUSE_BIZ_KEY = makeBusinessFactKey("spouse-biz");
    const SPOUSE_CREDIT_KEY = "small_employer_health_credit.spouse";
    const spouseBiz: BusinessFactValue = {
      ...company,
      owner: "spouse",
      name: "Spouse Studio",
      ein: "00-0008949",
      expenses: { ...company.expenses, employeeBenefitPrograms: 25_000 },
    };
    const mfjDecisions = (base: Scenario) => [
      ...base.decisions.filter((item) => item.decisionKey !== "decisions.scope.filing_status"),
      decision(base, "decisions.scope.filing_status", "married_filing_jointly"),
    ];
    const spouseIdFacts = [
      identityFact({
        userId: jaim.userId,
        taxYear: jaim.taxYear,
        suffix: "spouse.name.first",
        value: "Sera",
      }),
      identityFact({
        userId: jaim.userId,
        taxYear: jaim.taxYear,
        suffix: "spouse.name.last",
        value: "Tavren",
      }),
      identityFact({
        userId: jaim.userId,
        taxYear: jaim.taxYear,
        suffix: "spouse.ssn",
        value: "400-00-8949",
      }),
      identityFact({
        userId: jaim.userId,
        taxYear: jaim.taxYear,
        suffix: "spouse.dob",
        value: "05/12/1980",
      }),
    ];
    const groupOf = (activityKey: string, ein: string) => ({
      activityKey,
      shopCoverage: true,
      qualifyingArrangement: true,
      employmentTaxEin: ein,
      creditClaimedBefore2024: false,
      averagePremium: { employeeOnly: 10_000, family: 20_000 },
      stateSubsidiesAndCredits: 0,
      employees: Array.from({ length: 8 }, (_, idx) => ({
        name: `Emp ${idx + 1}`,
        hoursOfService: 2_080,
        wages: 30_000,
        coverage: [
          { tier: "employee_only" as const, employerPremiumsPaid: 2_500, annualPremium: 4_000 },
        ],
      })),
    });

    it("files two Forms 8941 on MFJ, places K-1 Line 15 once on copy 0, and sends both credits to Form 3800", () => {
      const taxpayerGroup = groupOf(COMPANY_KEY, "00-0008941");
      const spouseGroup = groupOf(SPOUSE_BIZ_KEY, "00-0008949");
      const out = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: taxpayerGroup }, [
          ...spouseIdFacts,
          factRow(jaim, SPOUSE_BIZ_KEY, spouseBiz),
          factRow(jaim, SPOUSE_CREDIT_KEY, spouseGroup),
        ]),
        mfjDecisions(jaim),
      );
      expect(out.files("form-8941")).toBe(true);
      expect(out.copyCount("form-8941")).toBe(2);
      // Each spouse has 8 FTEs ($20,000 premiums -> $10,000 Line 12 credit, no FTE phaseout).
      expect(out.copyValue("form-8941", 0, LINES.l12)).toBe(10_000);
      expect(out.copyValue("form-8941", 0, LINES.l15)).toBe(1_850);
      expect(out.copyValue("form-8941", 0, LINES.l16)).toBe(11_850);
      expect(out.copyValue("form-8941", 1, LINES.l12)).toBe(10_000);
      // K-1 Line 15 is placed once on copy 0, not duplicated on copy 1.
      expect(out.copyValue("form-8941", 1, LINES.l15)).toBeUndefined();
      expect(out.copyValue("form-8941", 1, LINES.l16)).toBe(10_000);
      // Both Schedule C businesses reduce line 14 by $10,000.
      expect(out.copyValue("schedule-c", 0, LINE_14)).toBe(STATED_LINE_14 - 10_000);
      expect(out.copyValue("schedule-c", 1, LINE_14)).toBe(25_000 - 10_000);
      // Form 3800 line 4h gets $10,000 + $10,000 + $1,850 K-1 = $21,850.
      expect(out.value("form-3800", COL_E)).toBe(21_850);
    });

    it("reports a gap for multiple Forms 8941 on a non-MFJ return or for the same spouse on MFJ", () => {
      const group1 = groupOf(COMPANY_KEY, "00-0008941");
      const group2 = groupOf(SECOND_KEY, "00-0008942");
      // Single filer with 2 facts -> gap.
      const singleOut = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: group1 }, [
          factRow(jaim, SECOND_KEY, secondBiz),
          factRow(jaim, "small_employer_health_credit.two", group2),
        ]),
      );
      expect(isGap(singleOut.field("form-8941", LINES.l12))).toBe(true);
      expect(isGap(singleOut.field("form-3800", COL_E))).toBe(true);
      // MFJ with 2 facts both belonging to taxpayer (same spouse) -> gap.
      const sameSpouseOut = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: group1 }, [
          ...spouseIdFacts,
          factRow(jaim, SECOND_KEY, secondBiz),
          factRow(jaim, "small_employer_health_credit.two", group2),
        ]),
        mfjDecisions(jaim),
      );
      expect(isGap(sameSpouseOut.field("form-8941", LINES.l12))).toBe(true);
      expect(isGap(sameSpouseOut.field("form-3800", COL_E))).toBe(true);
      // MFJ with >2 facts -> gap.
      const threeCopiesOut = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: group1 }, [
          ...spouseIdFacts,
          factRow(jaim, SECOND_KEY, secondBiz),
          factRow(jaim, SPOUSE_BIZ_KEY, spouseBiz),
          factRow(jaim, "small_employer_health_credit.two", group2),
          factRow(jaim, SPOUSE_CREDIT_KEY, groupOf(SPOUSE_BIZ_KEY, "00-0008949")),
        ]),
        mfjDecisions(jaim),
      );
      expect(isGap(threeCopiesOut.field("form-8941", LINES.l12))).toBe(true);
      expect(isGap(threeCopiesOut.field("form-3800", COL_E))).toBe(true);
    });
  });

  describe("8941-F3: qualifying arrangement confirmation", () => {
    it("qualifyingArrangement: false claims no credit, files no Form 8941, and leaves Schedule C line 14 unreduced", () => {
      const out = evaluate(
        jaim,
        factsWith(
          jaim,
          credit({ qualifyingArrangement: false } as Partial<SmallEmployerHealthCreditFactValue>),
        ),
      );
      expect(out.files("form-8941")).toBe(false);
      expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
      // Form 3800 gets only the K-1 credit ($1,850), not the employer's credit.
      expect(out.value("form-3800", COL_E)).toBe(1_850);
    });

    it("omitted qualifyingArrangement waits on the fact and does not silently claim a credit", () => {
      const { qualifyingArrangement: _, ...omitted } =
        healthCredit as SmallEmployerHealthCreditFactValue & {
          qualifyingArrangement?: boolean;
        };
      const out = evaluate(jaim, factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: omitted }));
      expect(out.files("form-8941")).toBe(true);
      expect(out.missing("form-8941")).toContain(SMALL_EMPLOYER_HEALTH_CREDIT_KEY);
      expect(out.line(LINES.l12)).toBeUndefined();
      expect(out.value("schedule-c", LINE_14)).toBe(STATED_LINE_14);
      expect(out.value("form-3800", COL_E)).toBe(1_850);
    });
  });

  describe("8941-F4: household and nonbusiness employees", () => {
    it("includes household employees in Form 8941 lines 1-14, excludes their credit share from Schedule C line 14 reduction, and routes their share as non-passive to Form 3800", () => {
      const mixed = {
        ...healthCredit,
        qualifyingArrangement: true,
        activityKey: COMPANY_KEY,
        stateSubsidiesAndCredits: 0,
        averagePremium: { employeeOnly: 12_000, family: 24_000 },
        employees: [
          {
            name: "Business Employee",
            hoursOfService: 2_080,
            wages: 30_000,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 10_000,
                annualPremium: 12_000,
              },
            ],
          },
          {
            name: "Household Nanny",
            hoursOfService: 2_080,
            wages: 30_000,
            household: true,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 6_000,
                annualPremium: 10_000,
              },
            ],
          },
        ],
      };
      const biz = {
        ...company,
        expenses: { ...company.expenses, employeeBenefitPrograms: 10_000 },
      };
      const out = evaluate(
        jaim,
        factsWith(jaim, { [COMPANY_KEY]: biz, [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: mixed }),
      );
      // Total premiums $16,000 -> Line 12 = $8,000 ($5,000 business + $3,000 household).
      expect(out.line(LINES.l1)).toBe(2);
      expect(out.line(LINES.l2)).toBe(2);
      expect(out.line(LINES.l12)).toBe(8_000);
      expect(out.line(LINES.l13)).toBe(2);
      // Schedule C line 14 is reduced ONLY by the business's $5,000 share (to $5,000), not $8,000!
      expect(out.value("schedule-c", LINE_14)).toBe(10_000 - 5_000);
      // Form 3800 line 4h receives the full $8,000 own credit + $1,850 K-1 = $9,850.
      expect(out.value("form-3800", COL_E)).toBe(9_850);
    });

    it("supports a household-only employer with no Schedule C or Schedule F activity", () => {
      const householdOnly = {
        shopCoverage: true,
        qualifyingArrangement: true,
        creditClaimedBefore2024: false,
        averagePremium: { employeeOnly: 10_000, family: 20_000 },
        stateSubsidiesAndCredits: 0,
        employees: [
          {
            name: "Household Caregiver",
            hoursOfService: 2_080,
            wages: 28_000,
            household: true,
            coverage: [
              { tier: "employee_only" as const, employerPremiumsPaid: 6_000, annualPremium: 8_000 },
            ],
          },
        ],
      };
      const out = evaluate(
        jaim,
        factsWith(jaim, {
          [COMPANY_KEY]: undefined,
          [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: householdOnly,
        }),
      );
      expect(out.files("form-8941")).toBe(true);
      expect(out.line(LINES.l12)).toBe(3_000);
      // Form 3800 line 4h receives $3,000 non-passive household credit + $1,850 K-1 = $4,850.
      expect(out.value("form-3800", COL_E)).toBe(4_850);
    });
  });

  describe("8941-F6: $0-premium coverage entries excluded from lines 13 and 14", () => {
    it("does not count an employee with employerPremiumsPaid: 0 and no insurer subsidy on lines 13 or 14", () => {
      const withZero = {
        ...healthCredit,
        qualifyingArrangement: true,
        stateSubsidiesAndCredits: 0,
        averagePremium: { employeeOnly: 10_000, family: 20_000 },
        employees: [
          {
            name: "Paid Emp",
            hoursOfService: 2_080,
            wages: 25_000,
            coverage: [
              { tier: "employee_only" as const, employerPremiumsPaid: 5_000, annualPremium: 8_000 },
            ],
          },
          {
            name: "Zero Employer Paid Emp",
            hoursOfService: 2_080,
            wages: 25_000,
            coverage: [{ tier: "family" as const, employerPremiumsPaid: 0, annualPremium: 12_000 }],
          },
        ],
      };
      const out = evaluate(jaim, factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: withZero }));
      expect(out.line(LINES.l1)).toBe(2);
      expect(out.line(LINES.l2)).toBe(2);
      expect(out.line(LINES.l12)).toBe(2_500);
      expect(out.line(LINES.l13)).toBe(1);
      expect(out.line("0.line.14_ftes_for_line_13_employees")).toBe(1);
    });
  });

  describe("8941-F18: per-employee / per-plan rating-area averagePremium", () => {
    it("uses per-employee averagePremium override for multi-SHOP rating areas", () => {
      // County A average $7,000; County B average $9,000. Each pays 100% of an $8,000 plan -> Line 4 = $16,000, Line 5 = $16,000, Line 12 = $8,000.
      const multiShop = {
        ...healthCredit,
        qualifyingArrangement: true,
        stateSubsidiesAndCredits: 0,
        averagePremium: { employeeOnly: 7_000, family: 18_000 },
        employees: [
          {
            name: "County A Emp",
            hoursOfService: 2_080,
            wages: 25_000,
            coverage: [
              { tier: "employee_only" as const, employerPremiumsPaid: 8_000, annualPremium: 8_000 },
            ],
          },
          {
            name: "County B Emp",
            hoursOfService: 2_080,
            wages: 25_000,
            averagePremium: { employeeOnly: 9_000, family: 22_000 },
            coverage: [
              { tier: "employee_only" as const, employerPremiumsPaid: 8_000, annualPremium: 8_000 },
            ],
          },
        ],
      };
      const out = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: multiShop }),
      );
      expect(out.line("0.line.4_premiums_paid_qualifying_arrangement")).toBe(16_000);
      expect(out.line("0.line.5_premiums_at_average_premium")).toBe(16_000);
      expect(out.line(LINES.l12)).toBe(8_000);

      // Per-plan averagePremium override on coverage takes precedence over employee/fact defaults.
      const perPlan = {
        ...multiShop,
        employees: [
          multiShop.employees[0]!,
          {
            name: "Plan Override Emp",
            hoursOfService: 2_080,
            wages: 25_000,
            coverage: [
              {
                tier: "employee_only" as const,
                employerPremiumsPaid: 8_000,
                annualPremium: 8_000,
                averagePremium: { employeeOnly: 9_000, family: 22_000 },
              },
            ],
          },
        ],
      };
      const planOut = evaluate(
        jaim,
        factsWith(jaim, { [SMALL_EMPLOYER_HEALTH_CREDIT_KEY]: perPlan }),
      );
      expect(planOut.line("0.line.5_premiums_at_average_premium")).toBe(16_000);
      expect(planOut.line(LINES.l12)).toBe(8_000);
    });
  });
});
