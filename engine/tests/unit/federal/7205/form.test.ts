/*
 * Form 7205 on a whole return: who files, the rows, line 3, where line 3
 * goes (Schedule C line 27a, Schedule E line 19), the basis reduction on
 * Form 4562, the designer's Part IV, the gaps, and California. The synthetic
 * niall scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { loadFromFixtures } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeEnergyEfficientBuildingFactKey,
  type EnergyEfficientBuildingFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import {
  annexRetrofit,
  BUILDINGS,
  PRINT_SHOP_KEY,
  printShop,
  printShopBuilding,
  warehouseBuilding,
} from "../../../scenarios/synthetic/niall/facts.js";
import { niallScenario as base } from "../../../scenarios/synthetic/niall/index.js";

const [SHOP, WAREHOUSE, ANNEX] = BUILDINGS.map(([slug]) =>
  makeEnergyEfficientBuildingFactKey(slug),
);
const noBuildings = { [SHOP!]: undefined, [WAREHOUSE!]: undefined, [ANNEX!]: undefined };

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7205-test", taxYear: base.taxYear },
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
  const isGap = (formId: string, id: string) =>
    (value(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true ||
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, value, isGap, missing };
}

const LINE_3 = "0.line.3_total_section_179d_deduction";
const LINE_27A = "0.line.27a";
const LINE_31 = "0.line.31";
const LINE_19 = "0.line.19_other_a";
const BASIS_19J = "0.line.19j_row1_basis";
const OWNER = "0.header.claiming_as_building_owner";
const DESIGNER = "0.header.claiming_as_designer";

describe("the niall return", () => {
  const out = evaluate(base.facts);

  it("files Form 7205 from the building facts, as the building owner", () => {
    expect(out.files("form-7205")).toBe(true);
    expect([out.value("form-7205", OWNER), out.value("form-7205", DESIGNER)]).toEqual([
      true,
      false,
    ]);
    expect(out.value("form-7205", LINE_3)).toBe(57_840 + 5_600 + 2_500);
  });

  it("puts the business rows on Schedule C line 27a and the rental row on Schedule E line 19", () => {
    expect(out.value("schedule-c", LINE_27A)).toBe(57_840 + 2_500);
    expect(out.value("schedule-e", LINE_19)).toBe(5_600);
    expect(out.value("schedule-e", "0.line.19_other_description")).toBe(
      "Energy efficient commercial buildings deduction (Form 7205)",
    );
  });

  it("lowers the EECBP basis on Form 4562 by the deduction, so no cost is counted twice", () => {
    expect(out.value("form-4562", BASIS_19J)).toBe(180_000 - 57_840);
  });
});

describe("with no building facts", () => {
  const out = evaluate(factsWith(noBuildings));

  it("files no Form 7205 and leaves every other line as stated", () => {
    expect(out.files("form-7205")).toBe(false);
    expect(out.value("schedule-c", LINE_27A)).toBeUndefined();
    expect(out.value("schedule-e", LINE_19)).toBeUndefined();
    expect(out.value("form-4562", BASIS_19J)).toBe(180_000);
  });

  it("files the form when the decision says so, with blank lines", () => {
    const decided = evaluate(factsWith(noBuildings), [
      ...base.decisions,
      decision("decisions.scope.must_file_7205", true),
    ]);
    expect(decided.files("form-7205")).toBe(true);
    expect(decided.value("form-7205", LINE_3)).toBeUndefined();
    expect(decided.value("form-7205", OWNER)).toBeUndefined();
  });

  it("the decision false wins over the facts", () => {
    const refused = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7205", false),
    ]);
    expect(refused.files("form-7205")).toBe(false);
  });

  it("the decision false with building facts is a gap: no deduction or basis cut without the form", () => {
    const refused = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7205", false),
    ]);
    expect(refused.isGap("schedule-c", LINE_27A)).toBe(true);
    expect(refused.isGap("schedule-c", "0.line.13")).toBe(true);
    expect(refused.isGap("schedule-c", LINE_31)).toBe(true);
    expect(refused.isGap("schedule-e", LINE_19)).toBe(true);
    expect(refused.isGap("schedule-e", "0.line.21_income_or_loss_a")).toBe(true);
    expect(refused.value("form-1040", "line.15")).toBeUndefined();
  });

  it("the decision true keeps the deduction and the basis cut", () => {
    const kept = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7205", true),
    ]);
    expect(kept.value("schedule-c", LINE_27A)).toBe(60_340);
    expect(kept.value("schedule-e", LINE_19)).toBe(5_600);
    expect(kept.value("form-4562", BASIS_19J)).toBe(180_000 - 57_840);
  });
});

describe("who files", () => {
  it("a building under 25% savings is not claimed and does not file the form alone", () => {
    const out = evaluate(
      factsWith({ ...noBuildings, [SHOP!]: { ...printShopBuilding, savingsPercent: 24.5 } }),
    );
    expect(out.files("form-7205")).toBe(false);
    expect(out.value("schedule-c", LINE_27A)).toBeUndefined();
  });

  it("a malformed building fact is asked again", () => {
    const out = evaluate(factsWith({ [SHOP!]: { ...printShopBuilding, squareFootage: "big" } }));
    expect(out.files("form-7205")).toBe(true);
    expect(out.missing("form-7205")).toContain(SHOP);
  });
});

/* A designer of a city library's lighting: the allocation in Part IV, column 2(j). */
const designer: EnergyEfficientBuildingFactValue = {
  ...printShopBuilding,
  claimant: "designer",
  // Begun before January 29, 2023: column 1(d) with no Form 7220 (federal/7205/form7220.ts).
  installationBegan: "2022-12-05",
  building: { name: "Library", street: "301 S Center St", city: "Reno", state: "NV", zip: "89501" },
  squareFootage: 40_000,
  cost: 400_000,
  priorDeductions: 0,
  allocation: {
    identifiedOwner: "City of Reno",
    date: "2025-11-04",
    representativeName: "Dana Whitlock",
    representativeAddress: "1 E First St, Reno, NV 89501",
    amount: 150_000,
  },
  deductionOn: { kind: "business", businessKey: PRINT_SHOP_KEY },
};

describe("a designer", () => {
  const out = evaluate(factsWith({ ...noBuildings }, [row(SHOP!, designer)]));

  it("checks the designer box and takes the lesser of 2(i) and the allocation", () => {
    expect([out.value("form-7205", OWNER), out.value("form-7205", DESIGNER)]).toEqual([
      false,
      true,
    ]);
    // 4.82 x 40,000 = 192,800; the allocation is 150,000.
    expect(out.value("form-7205", "0.line.2_row_a_lesser_of_g_or_h_col_i")).toBe(192_800);
    expect(out.value("form-7205", "0.line.2_row_a_designer_allocation_col_j")).toBe(150_000);
    expect(out.value("form-7205", LINE_3)).toBe(150_000);
    expect(out.value("form-7205", "0.line.5_row_a_identified_owner_col_a")).toBe("City of Reno");
    expect(out.value("form-7205", "0.line.5_row_a_allocation_date_col_b")).toBe("11/04/2025");
  });

  it("deducts it on Schedule C and lowers no asset: the designer owns none", () => {
    expect(out.value("schedule-c", LINE_27A)).toBe(150_000);
    expect(out.value("form-4562", BASIS_19J)).toBe(180_000);
  });

  it("an owner leaves Part IV and column 2(j) blank", () => {
    const owner = evaluate(base.facts);
    expect(owner.value("form-7205", "0.line.5_row_a_identified_owner_col_a")).toBeUndefined();
    expect(owner.value("form-7205", "0.line.2_row_a_designer_allocation_col_j")).toBeUndefined();
  });
});

describe("gaps", () => {
  it("both statuses: the header boxes and line 3", () => {
    const out = evaluate(
      factsWith({}, [row(makeEnergyEfficientBuildingFactKey("library"), designer)]),
    );
    expect(out.isGap("form-7205", OWNER)).toBe(true);
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
    expect(out.isGap("schedule-e", LINE_19)).toBe(true);
  });

  it("more than four buildings file a second form; line 3 on the first holds the total", async () => {
    const extra = [1, 2].map((count) =>
      row(makeEnergyEfficientBuildingFactKey(`extra-${count}`), { ...annexRetrofit }),
    );
    const facts = factsWith({}, extra);
    const out = evaluate(facts);
    expect(out.value("form-7205", LINE_3)).toBe(65_940 + 2 * 2_500);
    expect(out.value("schedule-c", LINE_27A)).toBe(60_340 + 2 * 2_500);
    const spec = getFormSpec("form-7205");
    spec.register?.();
    const catalog = await loadFromFixtures([catalogPath(spec)]);
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    expect(spec.copies?.count(filingInfo)).toBe(2);
    const second = evaluateForm(
      spec.formId,
      {
        taxYear: base.taxYear,
        facts: makeFactsView(facts),
        decisions: makeDecisionsView(base.decisions),
        filingInfo: spec.copies?.select(filingInfo, 1),
      },
      catalog,
    );
    const value = (id: string) => {
      const found = second.fields.find((each) => each.fieldId === `form-7205.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    expect(value("0.line.2_row_a_section_179d_deduction_col_k")).toBe(2_500);
    expect(value("0.line.2_row_b_section_179d_deduction_col_k")).toBeUndefined();
    expect(value(OWNER)).toBe(true);
    expect(value(LINE_3)).toBeUndefined();
  });

  it("an EECBP row that names no 2025 asset stops the business's lines, not the form", () => {
    const unnamed = {
      ...printShopBuilding,
      deductionOn: { kind: "business", businessKey: PRINT_SHOP_KEY },
    };
    const out = evaluate(factsWith({ [SHOP!]: unnamed }));
    expect(out.value("form-7205", LINE_3)).toBe(65_940);
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
    expect(out.isGap("schedule-c", LINE_31)).toBe(true);
    expect(out.value("schedule-e", LINE_19)).toBe(5_600);
  });

  it("a deduction above the asset's cost", () => {
    const small = {
      ...printShop,
      depreciation: {
        ...printShop.depreciation,
        assets: [{ ...printShop.depreciation!.assets![0]!, cost: 50_000 }],
      },
    };
    const out = evaluate(factsWith({ [PRINT_SHOP_KEY]: small }));
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
  });

  it("a business that states its own line 27a amount", () => {
    const stated = {
      ...printShop,
      expenses: { ...printShop.expenses, energyEfficientBuildings: 1_000 },
    };
    const out = evaluate(factsWith({ [PRINT_SHOP_KEY]: stated }));
    expect(out.isGap("schedule-c", LINE_27A)).toBe(true);
  });

  it("an activity that is not on the return: line 3 has nowhere to go", () => {
    const elsewhere = {
      ...warehouseBuilding,
      deductionOn: { kind: "rental", rentalKey: "rental.property.gone" },
    };
    const out = evaluate(factsWith({ [WAREHOUSE!]: elsewhere }));
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    expect(out.value("schedule-e", LINE_19)).toBeUndefined();
  });

  it("EECBP placed in service in 2024 is not on the 2025 form", () => {
    const old = { ...printShopBuilding, placedInService: "2024-11-01" };
    const out = evaluate(factsWith({ [SHOP!]: old }));
    expect(out.isGap("form-7205", "0.line.2_row_a_section_179d_deduction_col_k")).toBe(true);
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
  });

  it("EEBRP whose final certification is not more than a year after it was placed in service", () => {
    const early = {
      ...annexRetrofit,
      certifier: { ...annexRetrofit.certifier, date: "2025-03-11" },
    };
    const out = evaluate(factsWith({ [ANNEX!]: early }));
    expect(out.isGap("form-7205", LINE_3)).toBe(true);
    const later = {
      ...annexRetrofit,
      certifier: { ...annexRetrofit.certifier, date: "2025-03-12" },
    };
    expect(evaluate(factsWith({ [ANNEX!]: later })).value("form-7205", LINE_3)).toBe(65_940);
  });
});

describe("California", () => {
  it("does not allow section 179D: Schedule CA lines 3 and 5 are a gap", () => {
    const decisions = [
      ...base.decisions.filter(
        (each) =>
          each.decisionKey !== "decisions.scope.must_file_ca_540" &&
          each.decisionKey !== "decisions.scope.ca_residency",
      ),
      decision("decisions.scope.must_file_ca_540", true),
      decision("decisions.scope.ca_residency", "full_year_resident"),
    ];
    const out = evaluate(base.facts, decisions);
    expect(out.isGap("schedule-ca", "0.line.b3_additions")).toBe(true);
    expect(out.isGap("schedule-ca", "0.line.b5_additions")).toBe(true);
    const none = evaluate(factsWith(noBuildings), decisions);
    expect(none.isGap("schedule-ca", "0.line.b3_additions")).toBe(false);
  });
});
