/*
 * FTB 4197 on a whole return: who files, what it asks, each column's source,
 * the gaps, and "no facts, nothing changes". The synthetic weiramon scenario
 * is the base.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  CA_AG_TRANSPORT_KEYS,
  CA_CANNABIS_EQUITY_KEYS,
  CA_DISABLED_ACCESS_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_FILING_STATUS_KEY,
  CA_FRESH_FRUIT_KEYS,
  CA_HIGH_ROAD_CANNABIS_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_RESEARCH_CREDIT_KEYS,
  DISABLED_ACCESS_KEYS,
  makeBusinessFactKey,
  makeCaCannabisActivityFactKey,
  makeCaCannabisEquityPassThroughFactKey,
  makeCaCannabisPassThroughFactKey,
  makeCaFreshFruitDonationFactKey,
  makeCaHighRoadCannabisPassThroughFactKey,
  makeCaTaxExpenditureExclusionFactKey,
  makeDisabledAccessFactKey,
  makeEnergyEfficientBuildingFactKey,
  makeFarmFactKey,
  makeSmallEmployerPlanFactKey,
  makeWorkOpportunityEmployeeFactKey,
  SPOUSE_KEYS,
  type BusinessFactValue,
  type FarmFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { EVIDENCE_SPLIT_GAP } from "../../../../../src/federal/schedule-c/vehicles.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { getFormSpec } from "../../../../../src/registry.js";
import { form4197Bindings } from "../../../../../src/state/ca/4197/bindings.js";
import {
  FARM_CALIFORNIA_GAP,
  RETURN_WIDE_ADJUSTMENT_GAP,
} from "../../../../../src/state/ca/4197/cannabisActivities.js";
import type { Form4197FilingInfo } from "../../../../../src/state/ca/4197/filingInfo.js";
import { CREDITS_USED_GAP, PASSIVE_WORKSHEET_GAP } from "../../../../../src/state/ca/4197/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { ASSAY_ID, LAB_ID, LAB_KEY } from "../../../../scenarios/synthetic/weiramon/facts.js";
import { weiramonScenario as base } from "../../../../scenarios/synthetic/weiramon/index.js";

const FORM = "form-4197";
const ACTIVITY_KEY = makeCaCannabisActivityFactKey(LAB_ID);
const ASSAY_KEY = makeCaCannabisPassThroughFactKey(ASSAY_ID);

const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const is4197Fact = (key: string) =>
  key.startsWith("ca_tax_expenditure_exclusion.") ||
  key.startsWith("ca_cannabis_activity.") ||
  key.startsWith("ca_cannabis_pass_through.");

/* The base facts with some replaced in place (the order of the rows stays); new keys go last. */
function withFacts(changes: Record<string, unknown>, facts = base.facts): TaxFactRow[] {
  const replaced = facts.map((fact) =>
    fact.key in changes ? row(fact.key, changes[fact.key], fact.category) : fact,
  );
  const added = Object.entries(changes)
    .filter(([key]) => !facts.some((fact) => fact.key === key))
    .map(([key, value]) => row(key, value, key.startsWith("farm.") ? "self_employment" : "other"));
  return [...replaced, ...added];
}

const LAB = base.facts.find((fact) => fact.key === LAB_KEY)?.value as BusinessFactValue;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-4197-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = FORM) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = FORM) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get(FORM)?.missingInputs ?? [];
  /* Every value of every other form that files. */
  const others = () => {
    const values = new Map<string, string>();
    for (const [formId, form] of result.forms) {
      if (formId === FORM || !form.mustFile.ok || !form.mustFile.value) continue;
      for (const each of form.fields) values.set(each.fieldId, JSON.stringify(each.result));
      values.set(`${formId}.mustFile`, "true");
    }
    return values;
  };
  return { files, field, value, missing, others, info: result.filingInfo };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason;

describe("FTB 4197 who files", () => {
  it("files with weiramon's items and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("no facts, nothing changes: without the items the form does not file and every other value is the same", () => {
    const withItems = evaluate(base.facts);
    const without = evaluate(base.facts.filter((fact) => !is4197Fact(fact.key)));
    expect(without.files(FORM)).toBe(false);
    expect([...without.others()]).toEqual([...withItems.others()]);
  });

  it("does not file without a California return", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_ca_540", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("files with a Form 540NR", () => {
    const decisions = [
      ...withDecision("decisions.scope.must_file_ca_540", false),
      decision("decisions.scope.must_file_540nr", true),
    ];
    expect(evaluate(base.facts, decisions).files(FORM)).toBe(true);
  });

  it("the explicit decision wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_4197", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("files with one exclusion alone, and not with an exclusion of 0", () => {
    const facts = base.facts.filter((fact) => !is4197Fact(fact.key));
    const key = makeCaTaxExpenditureExclusionFactKey("turf");
    const one = evaluate([...facts, row(key, { code: "TRWCP", amount: 2400 })]);
    expect(one.files(FORM)).toBe(true);
    expect(one.value("0.part1.1_expenditure_code_col_a")).toBe("TRWCP");
    expect(one.value("0.part1.1_exclusions_col_e")).toBe(2400);
    expect(one.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(evaluate([...facts, row(key, { code: "TRWCP", amount: 0 })]).files(FORM)).toBe(false);
  });

  it("asks again for an exclusion with an unknown code", () => {
    const key = makeCaTaxExpenditureExclusionFactKey("odd");
    const run = evaluate([...base.facts, row(key, { code: "DME", amount: 10 })]);
    expect(run.missing).toContain(key);
  });

  it("asks again for a cannabis activity that names no business on the return", () => {
    const run = evaluate(withFacts({ [ACTIVITY_KEY]: { businessKey: "business.other" } }));
    expect(run.missing).toContain(ACTIVITY_KEY);
  });
});

describe("FTB 4197 Part I, CBIS", () => {
  it("column (b) is Schedule C line 28 plus line 30", () => {
    const office = {
      ...LAB,
      homeOffice: {
        homeSquareFeet: 2000,
        businessSquareFeet: 200,
        sameAreaAllYear: true,
        allGrossIncomeFromHome: true,
      },
    };
    const run = evaluate(withFacts({ [LAB_KEY]: office }));
    // Line 30: 200 square feet × $5 = $1,000 (simplified method).
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(79000);
  });

  it("column (b) leaves out the cost of goods sold of a business that sells goods (Part III)", () => {
    const goods = {
      ...LAB,
      sellsGoods: true,
      costOfGoodsSold: {
        inventoryMethods: ["cost" as const],
        inventoryChange: false,
        beginningInventory: 0,
        purchases: 5000,
        endingInventory: 1000,
      },
    };
    const run = evaluate(withFacts({ [LAB_KEY]: goods }));
    // Line 28 only: the $4,000 of Part III is not a deduction (ca-4197-inst-2025::sec::column-a::b02).
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(78000);
  });

  it("column (b) is a gap while Schedule CA line 3 takes a return-wide amount", () => {
    const key = CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee;
    const run = evaluate(withFacts({ [key]: true }));
    expect(reasonOf(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(
      RETURN_WIDE_ADJUSTMENT_GAP,
    );
  });

  it("column (c) is the stated credit; column (d) is then a gap", () => {
    const run = evaluate(
      withFacts({ [ACTIVITY_KEY]: { businessKey: LAB_KEY, creditsGenerated: 1200 } }),
    );
    expect(run.value("0.part1.1_credits_generated_col_c")).toBe(1200);
    expect(reasonOf(run.field("0.part1.1_credits_claimed_used_col_d"))).toBe(CREDITS_USED_GAP);
  });

  it("column (b) for a farm is Schedule F line 33", () => {
    const farmKey = makeFarmFactKey("hemp-trials");
    const farm: Partial<FarmFactValue> = {
      owner: "taxpayer",
      activity: "Cannabis nursery",
      accountingMethod: "cash",
      materiallyParticipated: true,
      productSales: 30000,
      expenses: { seedsAndPlants: 2000, supplies: 5000 },
    };
    const run = evaluate(withFacts({ [farmKey]: farm, [ACTIVITY_KEY]: { farmKey } }));
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(7000);
    const depreciated = { ...farm, expenses: { ...farm.expenses, depreciation: 1000 } };
    const gap = evaluate(withFacts({ [farmKey]: depreciated, [ACTIVITY_KEY]: { farmKey } }));
    expect(reasonOf(gap.field("0.part1.1_deductions_claimed_col_b"))).toBe(FARM_CALIFORNIA_GAP);
  });

  it("more than five items: a second FTB 4197 prints the sixth", () => {
    const run = evaluate([
      ...base.facts,
      row(makeCaTaxExpenditureExclusionFactKey("mitigation"), { code: "WMP", amount: 900 }),
    ]);
    expect(run.value("0.part1.5_expenditure_code_col_a")).toBe("ZWE");
    expect(run.value("0.part1.5_exclusions_col_e")).toBe(6000);
    const spec = getFormSpec(FORM);
    expect(spec.copies?.count(run.info)).toBe(2);
    expect(spec.copies?.count(evaluate(base.facts).info)).toBe(1);
    const second = spec.copies?.select(run.info, 1) as Form4197FilingInfo;
    const bindings = form4197Bindings() as Record<
      string,
      (form: unknown, info: unknown) => unknown
    >;
    const read = (id: string) => bindings[id](undefined, second);
    expect(read("0.part1.1_expenditure_code_col_a")).toBe("WMP");
    expect(read("0.part1.1_exclusions_col_e")).toBe(900);
    expect(read("0.part1.2_expenditure_code_col_a")).toBeUndefined();
    expect(read("0.part2.1_pte_code_col_a")).toBeUndefined();
    expect(read("0.header.name_on_return")).toBe("Weiramon Taborwin");
  });

  it("column (g) and the SOS number stay blank for an individual", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.part1.1_other_amount_col_g")).toBeUndefined();
    expect(run.value("0.header.sos_file_number")).toBeUndefined();
    expect(run.value("0.header.id_number_type")).toBe("ssn_or_itin");
  });
});

describe("FTB 4197 Part II", () => {
  it("column (c) is column (b) with no suspended loss", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.part2.1_deductions_claimed_col_c")).toBe(41000);
    expect(run.value("0.part2.2_deductions_claimed_col_c")).toBe(23500);
  });

  it("column (c) is a gap for a passive loss", () => {
    const share = base.facts.find((fact) => fact.key === ASSAY_KEY)?.value as object;
    const run = evaluate(withFacts({ [ASSAY_KEY]: { ...share, lossSuspension: "passive" } }));
    expect(reasonOf(run.field("0.part2.1_deductions_claimed_col_c"))).toBe(PASSIVE_WORKSHEET_GAP);
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBe(41000);
  });

  it("credits from the entity print; the credits used are then a gap", () => {
    const share = base.facts.find((fact) => fact.key === ASSAY_KEY)?.value as object;
    const run = evaluate(withFacts({ [ASSAY_KEY]: { ...share, creditsFromPte: 800 } }));
    expect(run.value("0.part2.1_credits_from_pte_col_d")).toBe(800);
    expect(reasonOf(run.field("0.part2.1_credits_claimed_used_col_e"))).toBe(CREDITS_USED_GAP);
  });

  it("asks again for an entity with no deductions amount", () => {
    const run = evaluate(withFacts({ [ASSAY_KEY]: { entityName: "Delta Assay Partners" } }));
    expect(run.missing).toContain(ASSAY_KEY);
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBe(23500);
  });
});

describe("law audit: 4197-F1 (RDP joint-return header name)", () => {
  it("prints both partners' names on a joint California RDP return filed single federally", () => {
    const facts: TaxFactRow[] = [
      ...base.facts,
      row(CA_FILING_STATUS_KEY, "married_filing_jointly", "filing_status"),
      row(SPOUSE_KEYS.firstName, "Darin", "identity"),
      row(SPOUSE_KEYS.lastName, "Taborwin", "identity"),
    ];
    const run = evaluate(facts);
    expect(run.value("0.header.name_on_return")).toBe("Weiramon Taborwin & Darin Taborwin");
  });
});

describe("law audit: 4197-F2 (FTB 3821/3820 facts trigger FTB 4197 and populate Part I / Part II)", () => {
  const without4197 = base.facts.filter((fact) => !is4197Fact(fact.key));

  it("triggers FTB 4197 and emits a Part I CBIS row for an own FTB 3821 without a cannabis activity fact", () => {
    const run = evaluate([
      ...without4197,
      row(
        CA_CANNABIS_EQUITY_KEYS.licensee,
        {
          licenseeName: "Taborwin Analytical Lab",
          licenseNumber: "C8-0004197-LIC",
          feeReliefApprovedForPeriod: true,
        },
        "state_local_tax",
      ),
      row(CA_CANNABIS_EQUITY_KEYS.carryover, 0),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("0.part1.1_expenditure_code_col_a")).toBe("CBIS");
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(run.value("0.part1.1_credits_generated_col_c")).toBe(10000);
    expect(run.value("0.part1.1_credits_claimed_used_col_d")).toBe(
      run.value("0.line.5a_credit_claimed", "form-3821"),
    );
  });

  it("triggers FTB 4197 and emits a Part I CBIS row for an own FTB 3820 carryover without a cannabis activity fact", () => {
    const run = evaluate([...without4197, row(CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 4200)]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("0.part1.1_expenditure_code_col_a")).toBe("CBIS");
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(run.value("0.part1.1_credits_generated_col_c")).toBe(0);
    expect(run.value("0.part1.1_credits_claimed_used_col_d")).toBe(
      run.value("0.line.10a_credit_claimed", "form-3820"),
    );
  });

  it("triggers FTB 4197 and emits a Part II row for an unlinked FTB 3821 pass-through credit fact", () => {
    const run = evaluate([
      ...without4197,
      row(
        makeCaCannabisEquityPassThroughFactKey("emerald-tide"),
        {
          licenseeName: "Emerald Tide Collective LP",
          licenseNumber: "C11-0000821-LIC",
          credit: 2500,
          carryover: 0,
        },
        "state_local_tax",
      ),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("0.part1.1_expenditure_code_col_a")).toBeUndefined();
    expect(run.value("0.part2.1_pte_code_col_a")).toBe("CBIS");
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBeUndefined();
    expect(run.value("0.part2.1_deductions_claimed_col_c")).toBeUndefined();
    expect(run.value("0.part2.1_credits_from_pte_col_d")).toBe(2500);
    expect(run.value("0.part2.1_credits_claimed_used_col_e")).toBe(
      run.value("0.line.5a_credit_claimed", "form-3821"),
    );
  });

  it("triggers FTB 4197 and emits a Part II row for an unlinked FTB 3820 pass-through credit fact", () => {
    const run = evaluate([
      ...without4197,
      row(
        makeCaHighRoadCannabisPassThroughFactKey("harbor-light"),
        {
          entityName: "Harbor Light Dispensary LP",
          entityId: "202210738820",
          licenseNumber: "C10-0007310-LIC",
          tcrConfirmationNumber: "38207310",
          credit: 3412.6,
          carryover: 0,
        },
        "state_local_tax",
      ),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("0.part1.1_expenditure_code_col_a")).toBeUndefined();
    expect(run.value("0.part2.1_pte_code_col_a")).toBe("CBIS");
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBeUndefined();
    expect(run.value("0.part2.1_deductions_claimed_col_c")).toBeUndefined();
    expect(run.value("0.part2.1_credits_from_pte_col_d")).toBe(3413);
    expect(run.value("0.part2.1_credits_claimed_used_col_e")).toBe(
      run.value("0.line.10a_credit_claimed", "form-3820"),
    );
  });

  it("does not duplicate a Part II row when a ca_cannabis_pass_through fact already covers the entity", () => {
    const run = evaluate([
      ...base.facts,
      row(
        makeCaCannabisEquityPassThroughFactKey(ASSAY_ID),
        {
          licenseeName: "Delta Assay Partners",
          licenseNumber: "C11-0000419-LIC",
          credit: 2500,
          carryover: 0,
        },
        "state_local_tax",
      ),
    ]);
    expect(run.value("0.part2.1_pte_code_col_a")).toBe("CBIS");
    expect(run.value("0.part2.2_pte_code_col_a")).toBe("CBIS");
    expect(run.value("0.part2.3_pte_code_col_a")).toBeUndefined();
  });
});

describe("law audit: 4197-F3 (held Schedule C line 28 propagates gap or waits instead of $0)", () => {
  const secondLabKey = makeBusinessFactKey("second-lab");
  const secondLabActivityKey = makeCaCannabisActivityFactKey("second-lab");
  const secondLab: BusinessFactValue = {
    ...LAB,
    name: "Second Lab",
    expenses: { supplies: 5000 },
  };
  const twoLabs = [
    ...base.facts,
    row(secondLabKey, secondLab, "self_employment"),
    row(secondLabActivityKey, { businessKey: secondLabKey, creditsGenerated: 0 }),
  ];

  it("propagates a Form 8990 business interest gap on column (b) instead of coercing line 28 to $0", () => {
    const run = evaluate([
      ...twoLabs,
      row(BUSINESS_INTEREST_LIMIT_KEY, {
        averageAnnualGrossReceipts: 500000,
        taxShelter: false,
        priorYearCarryforward: 1000,
        carryforwardBusinessKey: "business.nonexistent",
      }),
    ]);
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
    expect(reasonOf(run.field("0.part1.1_deductions_claimed_col_b"))).toContain("Form 8990");
  });

  it("waits on column (b) while a Form 8990 business interest hold waits instead of coercing line 28 to $0", () => {
    const largeLab: BusinessFactValue = {
      ...LAB,
      grossReceipts: 35_000_000,
      expenses: { ...LAB.expenses, otherInterest: 10000 },
    };
    const run = evaluate(withFacts({ [LAB_KEY]: largeLab }, twoLabs));
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(false);
  });

  it("propagates carAndTruckGap (split substantiation evidence) on column (b) instead of coercing line 28 to $0", () => {
    const splitVehicles: BusinessFactValue = {
      ...LAB,
      expenses: { ...LAB.expenses, carAndTruck: 5000 },
      vehicles: [
        {
          placedInService: "2024-01-15",
          businessMiles: 3000,
          commutingMiles: 0,
          otherMiles: 500,
          standardMileageRate: false,
          depreciated: false,
          hasEvidence: true,
          evidenceIsWritten: true,
        },
        {
          placedInService: "2024-03-01",
          businessMiles: 2000,
          commutingMiles: 0,
          otherMiles: 200,
          standardMileageRate: false,
          depreciated: false,
          hasEvidence: false,
        },
      ],
    };
    const run = evaluate(withFacts({ [LAB_KEY]: splitVehicles }, twoLabs));
    expect(reasonOf(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(EVIDENCE_SPLIT_GAP);
  });

  it("waits on column (b) when fleetRateNotAllowed holds line 9 instead of coercing line 28 to $0", () => {
    const vehicle = {
      placedInService: "2024-01-15",
      businessMiles: 1000,
      commutingMiles: 0,
      otherMiles: 0,
      standardMileageRate: true,
      hasEvidence: true,
      evidenceIsWritten: true,
    };
    const fleetLab: BusinessFactValue = {
      ...LAB,
      vehicles: [vehicle, vehicle, vehicle, vehicle, vehicle],
      fiveOrMoreVehiclesAtOnce: true,
    };
    const run = evaluate(withFacts({ [LAB_KEY]: fleetLab }, twoLabs));
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(false);
  });

  it("propagates business.wageCreditGap on column (b) when Form 5884 is declined with targeted employee facts", () => {
    const withWages: BusinessFactValue = {
      ...LAB,
      expenses: { ...LAB.expenses, wages: 20000 },
    };
    const facts = [
      ...withFacts({ [LAB_KEY]: withWages }, twoLabs),
      row(
        makeWorkOpportunityEmployeeFactKey("emp1"),
        {
          name: "Alex Hire",
          activityKey: LAB_KEY,
          targetedGroup: "tanf",
          hoursWorked: 500,
          firstYearWages: 6000,
        },
        "self_employment",
      ),
    ];
    const run = evaluate(facts, withDecision("decisions.scope.must_file_5884", false));
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });
});

describe("law audit: 4197-F4 (Schedule C stated californiaDepreciation)", () => {
  it("applies business.californiaDepreciation when depreciation is stated via expenses.depreciation", () => {
    const lowerCa = evaluate(
      withFacts({
        [LAB_KEY]: {
          ...LAB,
          expenses: { ...LAB.expenses, depreciation: 10000 },
          californiaDepreciation: 6000,
        },
      }),
    );
    expect(lowerCa.value("0.part1.1_deductions_claimed_col_b")).toBe(78000 + 6000);

    const higherCa = evaluate(
      withFacts({
        [LAB_KEY]: {
          ...LAB,
          expenses: { ...LAB.expenses, depreciation: 10000 },
          californiaDepreciation: 12000,
        },
      }),
    );
    expect(higherCa.value("0.part1.1_deductions_claimed_col_b")).toBe(78000 + 12000);
  });

  it("waits on column (b) when expenses.depreciation > 0 and californiaDepreciation is omitted", () => {
    const run = evaluate(
      withFacts({
        [LAB_KEY]: {
          ...LAB,
          expenses: { ...LAB.expenses, depreciation: 10000 },
        },
      }),
    );
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(false);
  });
});

describe("law audit: 4197-F5 (Schedule CA lines 3 and 6 deduction adjustments guarded)", () => {
  const farmKey = makeFarmFactKey("cannabis-farm");
  const baseFarm: Partial<FarmFactValue> = {
    owner: "taxpayer",
    activity: "Cannabis nursery",
    accountingMethod: "cash",
    materiallyParticipated: true,
    productSales: 30000,
    expenses: { seedsAndPlants: 2000, supplies: 5000, pensionAndProfitSharing: 4000 },
  };
  const farmFacts = withFacts({ [farmKey]: baseFarm, [ACTIVITY_KEY]: { farmKey } });

  it("guards FTB 3831 Homeless Hiring Tax Credit deduction reduction on Schedule C and Schedule F", () => {
    const hhtcBusiness = (wagesDeductedOn: "schedule_c" | "schedule_f") => [
      row(
        CA_HOMELESS_HIRING_KEYS.business,
        {
          owner: "taxpayer",
          wagesDeductedOn,
          eligibleIndividuals: [
            { name: "Sam Worker", hoursWorked: 600, tentativeCreditReservation: true },
          ],
        },
        "self_employment",
      ),
      row(CA_HOMELESS_HIRING_KEYS.carryover, 0),
    ];
    const onC = evaluate([...base.facts, ...hhtcBusiness("schedule_c")]);
    expect(isGap(onC.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);

    const onF = evaluate([...farmFacts, ...hhtcBusiness("schedule_f")]);
    expect(isGap(onF.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);

    const waitingC = evaluate([
      ...base.facts,
      row(
        CA_HOMELESS_HIRING_KEYS.business,
        { owner: "taxpayer", wagesDeductedOn: "schedule_c", eligibleIndividuals: [] },
        "self_employment",
      ),
    ]);
    expect(waitingC.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(isGap(waitingC.field("0.part1.1_deductions_claimed_col_b"))).toBe(false);
  });

  it("guards FTB 3547 Donated Ag Products Transportation Credit deduction reduction on Schedule C and Schedule F", () => {
    const agTransport = (deductedOn: "schedule_c" | "schedule_f") => [
      row(
        CA_AG_TRANSPORT_KEYS.costs,
        { method: "actual", actualCosts: 1000, hasDoneeCertificate: true, deductedOn },
        "self_employment",
      ),
      row(CA_AG_TRANSPORT_KEYS.carryover, 0),
    ];
    const onC = evaluate([...base.facts, ...agTransport("schedule_c")]);
    expect(isGap(onC.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);

    const onF = evaluate([...farmFacts, ...agTransport("schedule_f")]);
    expect(isGap(onF.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });

  it("guards FTB 3814 New Donated Fresh Fruits or Vegetables Credit deduction reduction on Schedule C and Schedule F", () => {
    const freshFruit = (deductedOn: "schedule_c" | "schedule_f") => [
      row(
        makeCaFreshFruitDonationFactKey("lot-1"),
        {
          date: "2025-07-01",
          productType: "Produce",
          quantity: 100,
          unit: "pounds",
          county: "Sacramento",
          valuation: { method: "usda_market_price", marketPricePerUnit: 10 },
        },
        "self_employment",
      ),
      row(CA_FRESH_FRUIT_KEYS.deduction, { deductedOn }, "self_employment"),
      row(CA_FRESH_FRUIT_KEYS.carryover, 0),
    ];
    const onC = evaluate([...base.facts, ...freshFruit("schedule_c")]);
    expect(isGap(onC.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);

    const onF = evaluate([...farmFacts, ...freshFruit("schedule_f")]);
    expect(isGap(onF.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });

  it("guards CA-only FTB 3523 Research Credit deduction reduction without a federal Form 6765", () => {
    const run = evaluate([
      ...base.facts,
      row(
        CA_RESEARCH_CREDIT_KEYS.ownResearch,
        {
          method: "alternative_simplified",
          reducedCreditElection: false,
          businessKey: LAB_KEY,
          controlledGroup: false,
          expenses: { supplies: 20000 },
          priorThreeYearsQres: [0, 0, 0],
        },
        "self_employment",
      ),
      row(CA_RESEARCH_CREDIT_KEYS.carryover, 0),
    ]);
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });

  it("guards CA-only FTB 3548 Disabled Access Credit reduction when federal Form 8826 credit is $0", () => {
    const run = evaluate([
      ...base.facts,
      row(
        makeDisabledAccessFactKey("ramp"),
        {
          businessKey: LAB_KEY,
          expenditures: 200,
          deductedOn: "supplies",
        },
        "self_employment",
      ),
      row(DISABLED_ACCESS_KEYS.priorYearGrossReceipts, 500000),
      row(CA_DISABLED_ACCESS_KEYS.carryover, 0),
    ]);
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });

  it("guards Form 7205 IRC section 179D building deduction nonconformity on Schedule C", () => {
    const run = evaluate([
      ...base.facts,
      row(makeEnergyEfficientBuildingFactKey("bldg-1"), {
        claimant: "designer",
        building: {
          name: "Civic Center",
          street: "100 Main St",
          city: "Sacramento",
          state: "CA",
          zip: "95814",
        },
        placedInService: "2025-05-01",
        retrofitPlan: false,
        savingsPercent: 30,
        increasedAmountCriteriaMet: false,
        squareFootage: 10000,
        priorDeductions: 0,
        cost: 50000,
        certifier: {
          name: "Pat Engineer",
          date: "2025-06-01",
          employer: "CertCo",
          address: "200 Oak St, Sacramento, CA 95814",
        },
        allocation: {
          identifiedOwner: "City of Sacramento",
          date: "2025-06-15",
          representativeName: "J. Smith",
          representativeAddress: "300 I St, Sacramento, CA 95814",
          amount: 5000,
        },
        deductionOn: { kind: "business", businessKey: LAB_KEY },
      }),
    ]);
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });

  it("guards Schedule F Form 8881 startup-cost credit add-back (farmPlanCreditReduction)", () => {
    const run = evaluate([
      ...farmFacts,
      row(
        makeSmallEmployerPlanFactKey("farm-plan"),
        {
          name: "Nursery 401(k)",
          activityKey: farmKey,
          precedingYearEmployees: 5,
          startupCosts: {
            creditYear: 1,
            employeesBeforeFirstCreditYear: 5,
            qualifiedCosts: 2000,
            eligibleNonHighlyCompensated: 3,
            deductedOn: "pensionAndProfitSharing",
          },
        },
        "self_employment",
      ),
    ]);
    expect(isGap(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(true);
  });
});

describe("law audit: 4197-F6 (pending FTB 3821 approval waits on Part I column (c))", () => {
  it("waits on Part I column (c) when own ca_cannabis_equity.licensee omits feeReliefApprovedForPeriod", () => {
    const pendingLicensee = row(
      CA_CANNABIS_EQUITY_KEYS.licensee,
      {
        licenseeName: "Taborwin Analytical Lab",
        licenseNumber: "C8-0004197-LIC",
      },
      "state_local_tax",
    );
    const run = evaluate([
      ...base.facts,
      pendingLicensee,
      row(CA_CANNABIS_EQUITY_KEYS.carryover, 0),
    ]);
    expect(run.value("0.part1.1_credits_generated_col_c")).toBeUndefined();
    expect(run.value("0.part1.1_credits_claimed_used_col_d")).toBeUndefined();

    // Even when another credit is stated on the activity fact, column (c) still waits.
    const withOther = evaluate([
      ...withFacts({ [ACTIVITY_KEY]: { businessKey: LAB_KEY, creditsGenerated: 500 } }),
      pendingLicensee,
      row(CA_CANNABIS_EQUITY_KEYS.carryover, 0),
    ]);
    expect(withOther.value("0.part1.1_credits_generated_col_c")).toBeUndefined();
  });
});
