/*
 * Form 8915-F law-audit fixes (docs/law-audit/fixes/8915-f.md), covering all
 * confirmed Class 1 findings across Form 8915-F, Form 1040, Form 5329,
 * Form 8606, and California FTB 3805P.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  makeDisasterRetirementFactKey,
  makeRetirementDistributionFactKey,
  makeRothIraFactKey,
  type DisasterRetirementFactValue,
  type HomePurchaseDistribution,
  type RetirementDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { line1 } from "../../../../src/federal/8915-f/lines.js";
import { inHomePurchaseWindow } from "../../../../src/federal/8915-f/periods.js";
import { form8915FExclusionsOrGap } from "../../../../src/federal/8915-f/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import {
  DISASTER_FORM,
  HARDSHIP_401K_KEY,
  MARINE_401K_KEY,
  TRADITIONAL_IRA_KEY,
} from "../../../scenarios/synthetic/agelmar/facts.js";
import { agelmarScenario as base } from "../../../scenarios/synthetic/agelmar/index.js";
import { kereneDecisions } from "../../../scenarios/synthetic/kerene/decisions.js";
import { kereneFacts } from "../../../scenarios/synthetic/kerene/facts.js";
import {
  SEPTEMBER_IRA_KEY,
  DISASTER_FORM as SORILEA_DISASTER_FORM,
} from "../../../scenarios/synthetic/sorilea/facts.js";
import { sorileaScenario } from "../../../scenarios/synthetic/sorilea/index.js";

const FORM_KEY = makeDisasterRetirementFactKey("taxpayer-2024");
const isForm = (fact: TaxFactRow) => fact.key.startsWith("retirement.qualified_disaster.");
const otherFacts = base.facts.filter((fact) => !isForm(fact));
const template = base.facts.find(isForm)!;

const form = (value: Partial<DisasterRetirementFactValue>, key = FORM_KEY): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value: { ...DISASTER_FORM, ...value },
});

const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8915-f-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const evaluated = result.forms.get(formId);
    return evaluated?.mustFile.ok ? evaluated.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const FORM = "form-8915-f";

describe("8915-f-F1: Major Disaster Declarations ('DR') after 2020-12-27", () => {
  it.each([
    ["EM-3596-FL", "2024-10-11"],
    ["FM-5529-FL", "2024-10-11"],
    ["dr-9917-fl", "2024-10-11"],
    ["DR-9917-FL", "2020-12-27"],
  ])(
    "filters out non-qualifying disaster (%s declared %s) so $0 qualifies",
    (femaNumber, declarationDate) => {
      const run = evaluate([
        ...otherFacts,
        form({
          disasters: [
            {
              femaNumber,
              declarationDate,
              beginningDate: "2024-10-07",
              endingDate: "2024-11-08",
              mainHomeInAreaWithLoss: true,
            },
          ],
          qualifiedDisasterDistributions: [
            { distributionKey: TRADITIONAL_IRA_KEY, date: "2025-02-01" },
          ],
          homePurchaseDistributions: [],
          lastYearForm: undefined,
          repaymentsThisYear: undefined,
        }),
      ]);
      expect(run.files(FORM)).toBe(false);
      expect(run.value("form-1040", "line.4b")).toBe(25_000);
      expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(
        5_020,
      );
    },
  );

  it("drops an EM declaration from Item C and Part I when paired with a valid DR declaration", () => {
    const em = { ...DISASTER_FORM.disasters[0], femaNumber: "EM-3596-FL" };
    const dr = { ...DISASTER_FORM.disasters[1], femaNumber: "4747-DR-FL" };
    const run = evaluate([
      ...otherFacts,
      form({
        disasters: [em, dr],
        qualifiedDisasterDistributions: [
          { distributionKey: TRADITIONAL_IRA_KEY, date: "2025-03-03" },
        ],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value(FORM, "0.header.item_c_fema_number_1")).toBe("4747-DR-FL");
    expect(run.value(FORM, "0.header.item_c_fema_number_2")).toBeUndefined();
    expect(run.value(FORM, "1.line.1e_total_available_disaster_distribution_col_b")).toBe(22_000);
  });
});

describe("8915-f-F2: excluded 1099-R box 7 codes L, U, 9, and E", () => {
  it.each(["1L", "U", "9", "E"])("box 7 code %s is guarded as unsupported", (box7) => {
    const facts = otherFacts.map((each) =>
      each.key === MARINE_401K_KEY
        ? {
            ...each,
            value: { ...(each.value as RetirementDistributionFactValue), box7 },
          }
        : each,
    );
    const run = evaluate([
      ...facts,
      form({
        qualifiedDisasterDistributions: [{ distributionKey: MARINE_401K_KEY, date: "2025-02-14" }],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.field(FORM, "2.line.15_amount_subject_to_tax")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-1040", "line.5b")).toMatchObject(UNSUPPORTED);
  });
});

describe("8915-f-F3: non-eligible plan box 7 codes D, F, and C", () => {
  it.each(["7D", "F", "4C"])("box 7 code %s is guarded as unsupported", (box7) => {
    const facts = otherFacts.map((each) =>
      each.key === MARINE_401K_KEY
        ? {
            ...each,
            value: { ...(each.value as RetirementDistributionFactValue), box7 },
          }
        : each,
    );
    const run = evaluate([
      ...facts,
      form({
        qualifiedDisasterDistributions: [{ distributionKey: MARINE_401K_KEY, date: "2025-02-14" }],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.field(FORM, "2.line.15_amount_subject_to_tax")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-1040", "line.5b")).toMatchObject(UNSUPPORTED);
  });
});

describe("8915-f-F4: Form 8915-F gaps propagate to Form 8606 and CA FTB 3805P", () => {
  it("Form 8606 lines 15b and 15c are unsupported on a SAME_YEAR_GAP instead of leaking double totals", () => {
    const secondKey = makeDisasterRetirementFactKey("taxpayer-2025-dup");
    const sorileaTemplate = sorileaScenario.facts.find(isForm)!;
    const dupForm: TaxFactRow = {
      ...sorileaTemplate,
      id: `f-${secondKey}`,
      key: secondKey,
      value: SORILEA_DISASTER_FORM,
    };
    const run = evaluate([...sorileaScenario.facts, dupForm], sorileaScenario.decisions);
    expect(run.field("form-8606", "1.line.15b_qualified_disaster_distributions")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.field("form-8606", "1.line.15c_taxable_traditional_distributions")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.field("form-1040", "line.4b")).toMatchObject(UNSUPPORTED);
  });

  it("Form 8606 lines 25b and 25c are unsupported on a Roth IRA SAME_YEAR_GAP", () => {
    const secondKey = makeDisasterRetirementFactKey("taxpayer-2025-dup");
    const sorileaTemplate = sorileaScenario.facts.find(isForm)!;
    const facts = sorileaScenario.facts.map((fact) =>
      fact.key === SEPTEMBER_IRA_KEY
        ? {
            ...fact,
            value: { payerName: "Roth IRA", box1: 25_000, box7: "J", box7IraSepSimple: false },
          }
        : fact,
    );
    const rothFact: TaxFactRow = {
      ...sorileaTemplate,
      id: "f-roth",
      key: makeRothIraFactKey("taxpayer"),
      value: { contributionBasis: 5_000, conversionAndRolloverBasis: 0 },
    };
    const dupForm: TaxFactRow = {
      ...sorileaTemplate,
      id: `f-${secondKey}`,
      key: secondKey,
      value: SORILEA_DISASTER_FORM,
    };
    const run = evaluate([...facts, rothFact, dupForm], sorileaScenario.decisions);
    expect(
      run.field("form-8606", "1.line.25b_roth_qualified_disaster_distributions"),
    ).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8606", "1.line.25c_taxable_roth_distributions")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("CA FTB 3805P propagates Form 8915-F gaps and form8915FExclusionsOrGap returns an empty map", () => {
    const caBase = kereneFacts.filter(
      (each) => each.category !== "retirement" && each.category !== "hsa",
    );
    const k1Key = makeRetirementDistributionFactKey("payer", "k1");
    const caFact = (category: string, key: string, value: unknown): TaxFactRow => ({
      ...kereneFacts[0],
      id: `f-${key}`,
      category,
      key,
      value,
    });
    const disasterVal: DisasterRetirementFactValue = {
      owner: "taxpayer",
      disasterYear: 2024,
      disasters: [
        {
          femaNumber: "DR-9922-FL",
          declarationDate: "2025-01-10",
          beginningDate: "2024-12-27",
          endingDate: "2025-01-31",
          mainHomeInAreaWithLoss: true,
        },
      ],
      qualifiedDisasterDistributions: [{ distributionKey: k1Key, date: "2025-02-14" }],
    };
    const facts = [
      ...caBase,
      caFact("retirement", k1Key, {
        payerName: "Payer",
        box1: 30_000,
        box2a: 30_000,
        box7: "1",
        box7IraSepSimple: false,
      }),
      caFact("retirement", makeDisasterRetirementFactKey("taxpayer-2024-a"), disasterVal),
      caFact("retirement", makeDisasterRetirementFactKey("taxpayer-2024-b"), disasterVal),
    ];
    const inputs = makeResolverInputs({ facts, decisions: kereneDecisions });
    const ex = form8915FExclusionsOrGap(inputs);
    expect(ex.gap).toBeDefined();
    expect(ex.exclusions.size).toBe(0);

    const run = evaluate(facts, kereneDecisions);
    expect(run.field("form-3805p", "0.part1.line_1_early_distributions_in_income")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.field("form-3805p", "0.part1.line_4_early_distribution_tax_due")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.field("form-540", "line.63_other_taxes_credit_recapture")).toMatchObject(
      UNSUPPORTED,
    );
  });
});

describe("8915-f-F5: deceased taxpayer 3-year spread acceleration guard", () => {
  const death = (date: string) => extraFact("identity", DATE_OF_DEATH_KEYS.taxpayer, date);

  it("guards when owner died in 2025 with a 2024 lastYearForm spread", () => {
    const run = evaluate([
      ...otherFacts,
      death("08/15/2025"),
      form({
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [],
        lastYearForm: { line11: 7_000, line13: 7_000 },
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.field(FORM, "2.line.13_total_income_this_year")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-1040", "line.5b")).toMatchObject(UNSUPPORTED);
  });

  it("guards when owner died in 2025 with an un-elected current-year spread", () => {
    const run = evaluate([
      ...otherFacts,
      death("08/15/2025"),
      form({
        qualifiedDisasterDistributions: [
          { distributionKey: TRADITIONAL_IRA_KEY, date: "2025-03-03" },
        ],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.field(FORM, "2.line.22_taxable_amount_this_year")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-1040", "line.4b")).toMatchObject(UNSUPPORTED);
  });

  it("allows 2025 death when electNotToSpread is true and no 2024 spread exists", () => {
    const run = evaluate([
      ...otherFacts,
      death("08/15/2025"),
      form({
        electNotToSpread: true,
        qualifiedDisasterDistributions: [
          { distributionKey: TRADITIONAL_IRA_KEY, date: "2025-03-03" },
        ],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.value(FORM, "2.line.22_taxable_amount_this_year")).toBe(25_000);
  });

  it("allows 2025 death when only a 2023 formTwoYearsAgo spread remains (2025 is year 3)", () => {
    const run = evaluate([
      ...otherFacts,
      death("08/15/2025"),
      form({
        disasterYear: 2023,
        disasters: [
          {
            femaNumber: "DR-4700-FL",
            declarationDate: "2023-05-01",
            beginningDate: "2023-04-15",
            mainHomeInAreaWithLoss: true,
          },
        ],
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        formTwoYearsAgo: { line11: 3_000 },
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.value(FORM, "2.line.12_income_for_prior_years")).toBe(3_000);
    expect(run.value(FORM, "2.line.15_amount_subject_to_tax")).toBe(3_000);
  });

  it("does not guard a 2026 date of death on a 2025 return", () => {
    const run = evaluate([...base.facts, death("02/10/2026")]);
    expect(run.value(FORM, "2.line.15_amount_subject_to_tax")).toBe(5_100);
  });
});

describe("8915-f-F6: nonzero earlierQualifiedDisasterDistributions counts without onEarlierForm8915F", () => {
  it("line1 counts a disaster with earlier > 0 even when onEarlierForm is false", () => {
    expect(
      line1([
        {
          onEarlierForm: false,
          earlier: 15_000,
          periodStart: "2024-10-07",
          periodEnd: "2025-04-08",
        },
      ]),
    ).toEqual({
      line1a: 22_000,
      line1b: 15_000,
      line1c: 7_000,
      line1d: 0,
      line1e: 7_000,
    });
  });

  it("caps 2025 QDD at remaining $7,000 when onEarlierForm8915F is omitted", () => {
    const [storm] = DISASTER_FORM.disasters;
    const run = evaluate([
      ...otherFacts,
      form({
        disasters: [
          {
            femaNumber: storm.femaNumber,
            declarationDate: storm.declarationDate,
            beginningDate: storm.beginningDate,
            endingDate: storm.endingDate,
            mainHomeInAreaWithLoss: true,
            earlierQualifiedDisasterDistributions: 15_000,
          },
        ],
        qualifiedDisasterDistributions: [
          { distributionKey: TRADITIONAL_IRA_KEY, amount: 20_000, date: "2025-02-01" },
        ],
        homePurchaseDistributions: [],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.value(FORM, "1.line.1b_prior_year_disaster_distributions_col_b")).toBe(15_000);
    expect(run.value(FORM, "1.line.1e_total_available_disaster_distribution_col_b")).toBe(7_000);
    expect(run.value(FORM, "1.line.6_total_qualified_disaster_distributions")).toBe(7_000);
  });
});

describe("8915-f-F13: Part IV repayment period check", () => {
  const longDisaster = {
    femaNumber: "DR-9950-FL",
    beginningDate: "2024-06-01",
    declarationDate: "2024-06-15", // repaymentPeriodEnd = 2024-12-12
    endingDate: "2024-12-15", // homePurchaseWindow ends 2025-01-14
    mainHomeInAreaWithLoss: false,
  };

  it("zeroes line 31 and Form 5329 exclusion when distribution date is past repaymentPeriodEnd", () => {
    const run = evaluate([
      ...otherFacts,
      form({
        disasters: [longDisaster],
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [
          { distributionKey: HARDSHIP_401K_KEY, date: "2025-01-10", repaid: 5_000 },
        ],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.value(FORM, "3.line.28_total_qualified_distributions")).toBe(12_000);
    expect(run.value(FORM, "3.line.31_total_repayments")).toBeUndefined();
    expect(run.value(FORM, "3.line.32_taxable_amount")).toBe(11_400);
    // All three 1099-Rs stay fully subject to 10% early tax: 25,000 + 13,800 + 11,400 = 50,200.
    expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(
      5_020,
    );
  });

  it("zeroes repayment when optional repaymentDate is after repaymentPeriodEnd or before distribution", () => {
    const lateRepay: HomePurchaseDistribution = {
      distributionKey: HARDSHIP_401K_KEY,
      date: "2025-01-20",
      repaid: 5_000,
      repaymentDate: "2025-07-10", // DR-9922-FL repaymentPeriodEnd is 2025-07-09
    };
    const lateRun = evaluate([
      ...otherFacts,
      form({
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [lateRepay],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(lateRun.value(FORM, "3.line.31_total_repayments")).toBeUndefined();
    expect(lateRun.value(FORM, "3.line.32_taxable_amount")).toBe(11_400);

    const earlyRepay: HomePurchaseDistribution = {
      ...lateRepay,
      repaymentDate: "2025-01-19",
    };
    const earlyRun = evaluate([
      ...otherFacts,
      form({
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [earlyRepay],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(earlyRun.value(FORM, "3.line.31_total_repayments")).toBeUndefined();

    const onTimeRepay: HomePurchaseDistribution = {
      ...lateRepay,
      repaymentDate: "2025-07-09",
    };
    const onTimeRun = evaluate([
      ...otherFacts,
      form({
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [onTimeRepay],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(onTimeRun.value(FORM, "3.line.31_total_repayments")).toBe(5_000);
    expect(onTimeRun.value(FORM, "3.line.32_taxable_amount")).toBe(6_400);
  });
});

describe("8915-f-F15: Part IV January 26, 2021 earliest start date", () => {
  it("inHomePurchaseWindow rejects beginningDate before 2021-01-26 and allows 2021-01-26", () => {
    expect(
      inHomePurchaseWindow(
        {
          femaNumber: "DR-4580-XX",
          declarationDate: "2021-02-01",
          beginningDate: "2021-01-25",
        },
        "2025-01-20",
      ),
    ).toBe(false);
    expect(
      inHomePurchaseWindow(
        {
          femaNumber: "DR-4581-XX",
          declarationDate: "2021-02-01",
          beginningDate: "2021-01-26",
        },
        "2025-01-20",
      ),
    ).toBe(true);
  });

  it("does not file Part IV for a 2021 disaster beginning 2021-01-25 with no endingDate", () => {
    const run = evaluate([
      ...otherFacts,
      form({
        disasterYear: 2021,
        disasters: [
          {
            femaNumber: "DR-4580-XX",
            declarationDate: "2021-02-01",
            beginningDate: "2021-01-25",
          },
        ],
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [
          { distributionKey: HARDSHIP_401K_KEY, date: "2025-01-20", repaid: 5_000 },
        ],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
    ]);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-1040", "line.5b")).toBe(25_200);
  });
});

describe("8915-f-F17: cross-form duplicate 1099-R over-naming across two Part IV-only forms", () => {
  const disaster2025 = {
    femaNumber: "DR-9960-FL",
    declarationDate: "2025-02-15",
    beginningDate: "2025-01-10",
    endingDate: "2025-02-01",
  };

  it("guards when two Part IV-only forms name the same 1099-R above box 1", () => {
    const facts = [
      ...otherFacts,
      form({
        disasterYear: 2024,
        disasters: [DISASTER_FORM.disasters[1]],
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [
          { distributionKey: HARDSHIP_401K_KEY, date: "2025-01-20", repaid: 5_000 },
        ],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
      form(
        {
          disasterYear: 2025,
          disasters: [disaster2025],
          qualifiedDisasterDistributions: [],
          homePurchaseDistributions: [
            { distributionKey: HARDSHIP_401K_KEY, date: "2025-01-20", repaid: 5_000 },
          ],
          lastYearForm: undefined,
          repaymentsThisYear: undefined,
        },
        makeDisasterRetirementFactKey("taxpayer-2025"),
      ),
    ];
    const run = evaluate(facts);
    expect(run.field(FORM, "3.line.28_total_qualified_distributions")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-1040", "line.5b")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-5329", "0.line.1_early_distributions_in_income")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("allows two Part IV-only forms splitting one 1099-R within box 1", () => {
    const facts = [
      ...otherFacts,
      form({
        disasterYear: 2024,
        disasters: [DISASTER_FORM.disasters[1]],
        qualifiedDisasterDistributions: [],
        homePurchaseDistributions: [
          { distributionKey: HARDSHIP_401K_KEY, amount: 6_000, date: "2025-01-20", repaid: 3_000 },
        ],
        lastYearForm: undefined,
        repaymentsThisYear: undefined,
      }),
      form(
        {
          disasterYear: 2025,
          disasters: [disaster2025],
          qualifiedDisasterDistributions: [],
          homePurchaseDistributions: [
            {
              distributionKey: HARDSHIP_401K_KEY,
              amount: 6_000,
              date: "2025-01-20",
              repaid: 2_000,
            },
          ],
          lastYearForm: undefined,
          repaymentsThisYear: undefined,
        },
        makeDisasterRetirementFactKey("taxpayer-2025"),
      ),
    ];
    const run = evaluate(facts);
    expect(run.value(FORM, "3.line.28_total_qualified_distributions")).toBe(6_000);
    // 13,800 (marine 401k) + (5,700 - 3,000) + (5,700 - 2,000) = 13,800 + 6,400 = 20,200.
    expect(run.value("form-1040", "line.5b")).toBe(20_200);
  });
});
