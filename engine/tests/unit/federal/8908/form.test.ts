/*
 * Form 8908 on a whole return: who files, each line, the items, Parts II and
 * III, the basis reduction, the gaps and Form 3800 line 1p. The synthetic
 * edelle scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  RAILROAD_TRACK_MAINTENANCE_KEY,
  businessesOnReturn,
  makeBusinessFactKey,
  makeEnergyEfficientHomeFactKey,
  makeGeneralBusinessCreditFactKey,
  makeInvestmentCreditPropertyFactKey,
  makePartnershipK1FactKey,
  rentalsOnReturn,
  type BusinessFactValue,
  type EnergyEfficientHomeFactValue,
  type InvestmentCreditPropertyFactValue,
  type RailroadTrackMaintenanceFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { businessBasis } from "../../../../src/federal/4562/assets.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  BUILDERS_ID,
  COMAL_KEY,
  CYPRESS_KEY,
  GRUENE_KEY,
  HOMES,
  buildersK1,
  cypressTriplex,
} from "../../../scenarios/synthetic/edelle/facts.js";
import { edelleScenario as base } from "../../../scenarios/synthetic/edelle/index.js";

const K1_KEY = makePartnershipK1FactKey(BUILDERS_ID);
const HOME_KEYS = HOMES.map(([slug]) => makeEnergyEfficientHomeFactKey(slug));
const COMAL_HOME = HOME_KEYS[0]!;
const CYPRESS_A = makeEnergyEfficientHomeFactKey("cypress-unit-a");
const GRUENE_1 = makeEnergyEfficientHomeFactKey("gruene-unit-1");
const homeOf = (key: string) => HOMES[HOME_KEYS.indexOf(key)]![1] as EnergyEfficientHomeFactValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const homeWith = (key: string, changes: Partial<EnergyEfficientHomeFactValue>) => ({
  [key]: { ...homeOf(key), ...changes },
});
const noHomes = Object.fromEntries(HOME_KEYS.map((key) => [key, undefined]));

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8908-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-8908", id);
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const A_YES = "0.header.a_eligible_contractor_yes";
const A_NO = "0.header.a_eligible_contractor_no";
const C_YES = "0.header.c_certification_before_acquisition_yes";
const C_NO = "0.header.c_certification_before_acquisition_no";
const ITEM_D = "0.header.d_number_of_certifiers";
const ITEM_E = "0.header.e_total_home_certifications";
const L1A = "0.line.1a_single_family_homes_not_zero_energy";
const L1B = "0.line.1b_single_family_credit";
const L2B = "0.line.2b_zero_energy_ready_credit";
const L3A = "0.line.3a_multifamily_wage_not_zero_energy";
const L3B = "0.line.3b_multifamily_wage_credit";
const L5B = "0.line.5b_multifamily_no_wage_credit";
const L7 = "1.line.7_credit_from_partnerships_s_corps";
const L8 = "1.line.8_total_energy_efficient_home_credit";
const ROW1_NAME = "1.part2.row1_certifier_name";
const ROW3_MODIFIED = "1.part2.row3_modified_certifications";
const HOME1_STREET = "2.part3.1_qualified_home_street_address_col_a";
const HOME8_ZIP = "2.part3.8_qualified_home_zip_col_d";
const P3800 = "2.part3.1p_form_8908_col_e";
const DEPRECIATION_A = "0.line.18_depreciation_or_depletion_a";
const DEPRECIATION_B = "0.line.18_depreciation_or_depletion_b";

describe("the edelle return", () => {
  const out = evaluate(base.facts);

  it("fills items A to E, Part I, Part II and Part III", () => {
    expect(out.files("form-8908")).toBe(true);
    expect([out.line(A_YES), out.line(A_NO), out.line(C_YES), out.line(C_NO)]).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect([
      out.line(ITEM_D),
      out.line(ITEM_E),
      out.line(L1A),
      out.line(L1B),
      out.line(L2B),
    ]).toEqual([3, 8, 1, 2500, undefined]);
    expect([out.line(L3A), out.line(L3B), out.line(L5B), out.line(L7), out.line(L8)]).toEqual([
      2, 5000, 500, 7500, 27500,
    ]);
    expect(out.line(ROW1_NAME)).toBe("Hill Country Energy Raters LLC");
    expect(out.line(ROW3_MODIFIED)).toBe(1);
    expect(out.line(HOME1_STREET)).toBe("214 Comal Bluff Drive");
    expect(out.line(HOME8_ZIP)).toBe("78155-2208");
    expect(out.missing("form-8908")).toEqual([]);
  });

  it("Form 3800 line 1p equals line 8: the own homes and the K-1", () => {
    expect(out.value("form-3800", P3800)).toBe(27500);
    expect(out.value("form-3800", "2.part3.1p_form_8908_col_a")).toBe(2);
  });

  it("each credit lowers its building's basis: Schedule E line 18 depreciates the cost less the credit", () => {
    // 357,500 / 27.5 × 9.5 / 12 = 10,291.67 (March, mid-month).
    expect(out.value("schedule-e", DEPRECIATION_A)).toBe(10292);
    // (1,100,000 − 15,000) / 27.5 × 7.5 / 12 = 24,659.09 (May).
    expect(out.value("schedule-e", DEPRECIATION_B)).toBe(24659);
    expect(out.value("form-4562", "0.line.19i_row1_basis")).toBe(357500);
  });
});

describe("no home facts and no code AM: nothing changes", () => {
  const facts = factsWith({
    ...noHomes,
    [K1_KEY]: { ...buildersK1, boxes: buildersK1.boxes.filter((box) => box.box !== "15") },
  });
  const out = evaluate(facts);

  it("Form 8908 does not file and the rentals depreciate their full cost", () => {
    expect(out.files("form-8908")).toBe(false);
    // 360,000 / 27.5 × 9.5 / 12 = 10,363.64.
    expect(out.value("schedule-e", DEPRECIATION_A)).toBe(10364);
    expect(
      rentalsOnReturn(facts, false).properties.map(
        (property) => property.value.depreciation?.assets?.[0]?.cost,
      ),
    ).toEqual([360000, 1100000, 780000]);
    expect(out.files("form-3800")).toBe(false);
  });
});

describe("who files", () => {
  it("a K-1 alone does not file the form; Form 3800 takes the K-1 credit directly", () => {
    const out = evaluate(factsWith(noHomes));
    expect(out.files("form-8908")).toBe(false);
    expect(out.value("form-3800", P3800)).toBe(7500);
  });

  it("with the decision true, a K-1 alone fills line 7 and line 8 and leaves the items blank", () => {
    const out = evaluate(factsWith(noHomes), [
      ...base.decisions,
      decision("decisions.scope.must_file_8908", true),
    ]);
    expect(out.files("form-8908")).toBe(true);
    expect([out.line(L7), out.line(L8), out.line(A_YES), out.line(ITEM_D)]).toEqual([
      7500,
      7500,
      undefined,
      undefined,
    ]);
    expect(out.value("form-3800", P3800)).toBe(7500);
  });

  it("homes that all answer No to an item do not file the form; with the decision true it stops at the No", () => {
    const failing = Object.fromEntries(
      HOME_KEYS.map((key) => [key, { ...homeOf(key), certifiedBeforeAcquisition: false }]),
    );
    expect(evaluate(factsWith(failing)).files("form-8908")).toBe(false);
    const out = evaluate(factsWith(failing), [
      ...base.decisions,
      decision("decisions.scope.must_file_8908", true),
    ]);
    expect([out.line(C_YES), out.line(C_NO), out.line(A_YES)]).toEqual([false, true, true]);
    expect([out.line(ITEM_D), out.line(L1B), out.line(L7), out.line(L8)]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("a home that answers No is not claimed; the others are, and its basis is not lowered", () => {
    const out = evaluate(factsWith(homeWith(COMAL_HOME, { basisDuringConstruction: false })));
    expect([out.line(L1A), out.line(ITEM_E), out.line(L8)]).toEqual([undefined, 7, 25000]);
    expect(out.line(HOME1_STREET)).toBe("1180 Gruene Crossing Unit 1");
    expect(out.value("schedule-e", DEPRECIATION_A)).toBe(10364);
  });

  it("a home acquired in 2024 or in a territory is not claimed", () => {
    const out = evaluate(
      factsWith({
        ...homeWith(COMAL_HOME, { acquiredOn: "2024-12-15" }),
        ...homeWith(CYPRESS_A, { address: { ...homeOf(CYPRESS_A).address, state: "PR" } }),
      }),
    );
    expect([out.line(L1A), out.line(L5B), out.line(ITEM_E)]).toEqual([undefined, undefined, 6]);
  });

  it("8908-F4: a home substantially completed on or before August 8, 2005 is not claimed; after August 8, 2005 is claimed", () => {
    const out = evaluate(
      factsWith(homeWith(COMAL_HOME, { substantiallyCompletedOn: "2005-08-08" })),
    );
    expect([out.line(L1A), out.line(ITEM_E), out.line(L8)]).toEqual([undefined, 7, 25000]);

    const outAfter = evaluate(
      factsWith(homeWith(COMAL_HOME, { substantiallyCompletedOn: "2005-08-09" })),
    );
    expect([outAfter.line(L1A), outAfter.line(ITEM_E), outAfter.line(L8)]).toEqual([1, 8, 27500]);
  });

  it("8908-F4: a home missing substantiallyCompletedOn is malformed and listed in missingInputs", () => {
    const { substantiallyCompletedOn: _omitted, ...withoutDate } = homeOf(
      COMAL_HOME,
    ) as unknown as Record<string, unknown>;
    const out = evaluate(factsWith({ [COMAL_HOME]: withoutDate }));
    expect(out.files("form-8908")).toBe(true);
    expect(out.missing("form-8908")).toEqual([COMAL_HOME]);
  });
});

describe("answers the form waits on", () => {
  it("a multifamily home with no prevailing wage answer is a missing input; lines 1 to 6 and 8 wait", () => {
    const out = evaluate(factsWith(homeWith(GRUENE_1, { prevailingWage: undefined })));
    expect(out.missing("form-8908")).toEqual([GRUENE_1]);
    expect([out.line(L1B), out.line(L3B), out.line(L8)]).toEqual([undefined, undefined, undefined]);
    expect([out.line(ITEM_D), out.line(ITEM_E), out.line(L7)]).toEqual([3, 8, 7500]);
  });

  it("a malformed home fact files the form and is listed", () => {
    const bad = makeEnergyEfficientHomeFactKey("broken");
    const out = evaluate(factsWith(noHomes, [row("other", bad, { program: "unknown" })]));
    expect(out.files("form-8908")).toBe(true);
    expect(out.missing("form-8908")).toEqual([bad]);
  });
});

describe("the basis reduction and its gaps", () => {
  it("a sold home's cost is in Part III of Schedule C: Form 3800 line 1p is a gap, Form 8908 keeps its lines", () => {
    const out = evaluate(
      factsWith(homeWith(COMAL_HOME, { costIn: { kind: "inventory", businessKey: "business.x" } })),
    );
    expect(out.line(L8)).toBe(27500);
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("an asset the rental does not hold is a gap on line 1p", () => {
    const out = evaluate(
      factsWith(
        homeWith(COMAL_HOME, { costIn: { kind: "rental", rentalKey: COMAL_KEY, asset: "Barn" } }),
      ),
    );
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("a rental that is not on the return is a gap on line 1p", () => {
    const out = evaluate(
      factsWith(
        homeWith(COMAL_HOME, {
          costIn: { kind: "rental", rentalKey: "rental.property.elsewhere", asset: "House" },
        }),
      ),
    );
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("credits above the asset's cost are a gap on line 1p", () => {
    const asset = cypressTriplex.depreciation!.assets![0]!;
    const lowered = { ...cypressTriplex, depreciation: { assets: [{ ...asset, cost: 2000 }] } };
    const out = evaluate(factsWith({ [CYPRESS_KEY]: lowered }));
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("a home leased by a Schedule C business lowers the business's 2025 asset", () => {
    const businessKey = makeBusinessFactKey("leasing");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "Leasing manufactured homes",
      grossReceipts: 20000,
      sellsGoods: false,
      materiallyParticipated: true,
      depreciation: {
        assets: [
          {
            description: "Manufactured home 7",
            placedInService: "2025-04-01",
            cost: 90000,
            recoveryClass: "residential_rental",
            method: "SL",
            convention: "MM",
          },
        ],
      },
    };
    const leased = homeWith(COMAL_HOME, {
      program: "manufactured_new_homes",
      certification: "zero_energy_ready",
      costIn: { kind: "business_asset", businessKey, asset: "Manufactured home 7" },
    });
    const facts = factsWith(leased, [row("self_employment", businessKey, business)]);
    // The credit comes off the business-use basis (Form 4562 assets.ts businessBasis), the cost stays as stated.
    const asset = businessesOnReturn(facts, false).businesses[0]?.value.depreciation?.assets?.[0];
    expect(asset && businessBasis(asset)).toBe(85000);
    expect(rentalsOnReturn(facts, false).properties[0]?.value.depreciation?.assets?.[0]?.cost).toBe(
      360000,
    );
    const out = evaluate(facts);
    expect([out.line(L1B), out.line(L2B)]).toEqual([undefined, 5000]);
    expect(out.value("form-3800", P3800)).toBe(30000);
  });

  it("4562-F20: the credit comes off the business-use basis, after the business-use percentage", () => {
    const businessKey = makeBusinessFactKey("leasing");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "Leasing manufactured homes",
      grossReceipts: 20000,
      sellsGoods: false,
      materiallyParticipated: true,
      depreciation: {
        assets: [
          {
            description: "Manufactured home 7",
            placedInService: "2025-04-01",
            cost: 90000,
            businessUsePercent: 80,
            recoveryClass: "residential_rental",
            method: "SL",
            convention: "MM",
          },
        ],
      },
    };
    const leased = homeWith(COMAL_HOME, {
      program: "manufactured_new_homes",
      certification: "zero_energy_ready",
      costIn: { kind: "business_asset", businessKey, asset: "Manufactured home 7" },
    });
    const facts = factsWith(leased, [row("self_employment", businessKey, business)]);
    const asset = businessesOnReturn(facts, false).businesses[0]?.value.depreciation?.assets?.[0];
    // $90,000 × 80% − $5,000 = $67,000, not ($90,000 − $5,000) × 80% = $68,000.
    expect(asset && businessBasis(asset)).toBe(67000);
  });

  it("the decision false with claimed homes is a gap on line 1p: the basis is still lowered from the facts", () => {
    const out = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8908", false),
    ]);
    expect(out.files("form-8908")).toBe(false);
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("a stated line 1p credit is a gap: Form 8908 figures it (3800/rows.ts ENGINE_FORM_LINES)", () => {
    const stated = row("other", makeGeneralBusinessCreditFactKey("home-credit"), {
      line: "1p",
      sourceForm: "8908",
      amount: 2500,
      passive: false,
    });
    const out = evaluate(factsWith(noHomes, [stated]));
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("8908-F2: Form 3468 rehabilitation or energy credit on the same asset makes Form 8908 line 8 and Form 3800 line 1p gaps", () => {
    const rehab = row("other", makeInvestmentCreditPropertyFactKey("comal-rehab"), {
      facility: {
        propertyType: "rehabilitation",
        constructionBegan: "2024-02-01",
        placedInService: "2025-03-01",
      },
      credit: {
        part: "rehabilitation",
        investment: {
          priorConservationDeduction: false,
          measuringPeriod: { begin: "2024-02-01", end: "2025-02-01" },
          adjustedBasis: 100000,
          expendituresInMeasuringPeriod: 150000,
          qualifiedExpenditures: 150000,
        },
      },
      passive: false,
      depreciationAsset: { activityKey: COMAL_KEY, asset: "Comal Bluff house" },
    } satisfies InvestmentCreditPropertyFactValue);
    const outRehab = evaluate(factsWith({}, [rehab]));
    expect(isGap(outRehab.field("form-8908", L8))).toBe(true);
    expect(isGap(outRehab.field("form-3800", P3800))).toBe(true);

    const energy = row("other", makeInvestmentCreditPropertyFactKey("comal-solar"), {
      facility: {
        propertyType: "solar",
        constructionBegan: "2024-06-01",
        placedInService: "2025-03-01",
        netOutputUnder1Mw: "yes",
        prevailingWage: "no",
        domesticContent: "no",
        energyCommunity: "no",
        lowIncome: "no",
      },
      credit: {
        part: "energy",
        investment: {
          property: { section: "solar", basis: 40000, kind: "electricity_or_heat" },
        },
      },
      passive: false,
      depreciationAsset: { activityKey: COMAL_KEY, asset: "Comal Bluff house" },
    } satisfies InvestmentCreditPropertyFactValue);
    const outEnergy = evaluate(factsWith({}, [energy]));
    expect(isGap(outEnergy.field("form-8908", L8))).toBe(true);
    expect(isGap(outEnergy.field("form-3800", P3800))).toBe(true);
  });

  it("8908-F2: non-47/48(a) Form 3468 parts, unlinked Form 3468 properties, and unclaimed homes do not trigger the overlap gap", () => {
    const cleanElectricity = row("other", makeInvestmentCreditPropertyFactKey("comal-clean"), {
      facility: {
        propertyType: "solar",
        constructionBegan: "2025-02-01",
        placedInService: "2025-03-01",
        netOutputUnder1Mw: "yes",
        prevailingWage: "no",
        domesticContent: "no",
        energyCommunity: "no",
        lowIncome: "no",
      },
      credit: {
        part: "clean_electricity",
        investment: { facilityBasis: 40000 },
      },
      passive: false,
      depreciationAsset: { activityKey: COMAL_KEY, asset: "Comal Bluff house" },
    } satisfies InvestmentCreditPropertyFactValue);
    const outClean = evaluate(factsWith({}, [cleanElectricity]));
    expect(outClean.line(L8)).toBe(27500);
    expect(outClean.value("form-3800", P3800)).toBe(27500);

    const energyOtherAsset = row("other", makeInvestmentCreditPropertyFactKey("other-solar"), {
      facility: {
        propertyType: "solar",
        constructionBegan: "2024-06-01",
        placedInService: "2025-03-01",
        netOutputUnder1Mw: "yes",
        prevailingWage: "no",
        domesticContent: "no",
        energyCommunity: "no",
        lowIncome: "no",
      },
      credit: {
        part: "energy",
        investment: {
          property: { section: "solar", basis: 40000, kind: "electricity_or_heat" },
        },
      },
      passive: false,
      depreciationAsset: "none",
    } satisfies InvestmentCreditPropertyFactValue);
    const outUnlinked = evaluate(factsWith({}, [energyOtherAsset]));
    expect(outUnlinked.line(L8)).toBe(27500);
    expect(outUnlinked.value("form-3800", P3800)).toBe(27500);

    const energyOnUnclaimed = row("other", makeInvestmentCreditPropertyFactKey("comal-solar"), {
      facility: {
        propertyType: "solar",
        constructionBegan: "2024-06-01",
        placedInService: "2025-03-01",
        netOutputUnder1Mw: "yes",
        prevailingWage: "no",
        domesticContent: "no",
        energyCommunity: "no",
        lowIncome: "no",
      },
      credit: {
        part: "energy",
        investment: {
          property: { section: "solar", basis: 40000, kind: "electricity_or_heat" },
        },
      },
      passive: false,
      depreciationAsset: { activityKey: COMAL_KEY, asset: "Comal Bluff house" },
    } satisfies InvestmentCreditPropertyFactValue);
    const outUnclaimed = evaluate(
      factsWith(homeWith(COMAL_HOME, { basisDuringConstruction: false }), [energyOnUnclaimed]),
    );
    expect(outUnclaimed.line(L8)).toBe(25000);
    expect(outUnclaimed.value("form-3800", P3800)).toBe(25000);
  });

  it("8908-F3: credits above business-use basis (businessUsePercent < 100) are a gap on line 1p", () => {
    const businessKey = makeBusinessFactKey("leasing");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "Leasing manufactured homes",
      grossReceipts: 20000,
      sellsGoods: false,
      materiallyParticipated: true,
      depreciation: {
        assets: [
          {
            description: "Manufactured home 7",
            placedInService: "2025-04-01",
            cost: 10000,
            businessUsePercent: 40,
            recoveryClass: "residential_rental",
            method: "SL",
            convention: "MM",
          },
        ],
      },
    };
    const leased = homeWith(COMAL_HOME, {
      program: "manufactured_new_homes",
      certification: "zero_energy_ready",
      costIn: { kind: "business_asset", businessKey, asset: "Manufactured home 7" },
    });
    const out = evaluate(factsWith(leased, [row("self_employment", businessKey, business)]));
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });

  it("8908-F3: rental personal-use days shrink remaining business-use basis below the credit and trigger line 1p gap", () => {
    const asset = cypressTriplex.depreciation!.assets![0]!;
    // $10,000 cost with 20% rental share (30 fair rental days / 150 total days) = $2,000 business-use basis < $2,500 credit.
    const personalUseRental = {
      ...cypressTriplex,
      fairRentalDays: 30,
      personalUseDays: 120,
      depreciation: { assets: [{ ...asset, cost: 10000 }] },
    };
    const out = evaluate(factsWith({ [CYPRESS_KEY]: personalUseRental }));
    expect(isGap(out.field("form-3800", P3800))).toBe(true);

    // $10,000 cost with 50% rental share (100 fair rental days / 200 total days) = $5,000 business-use basis >= $2,500 credit.
    const fittingRental = {
      ...cypressTriplex,
      fairRentalDays: 100,
      personalUseDays: 100,
      depreciation: { assets: [{ ...asset, cost: 10000 }] },
    };
    const outFits = evaluate(factsWith({ [CYPRESS_KEY]: fittingRental }));
    expect(outFits.value("form-3800", P3800)).toBe(27500);
  });

  it("8908-F3: prior credit basis reductions (Form 8900) lower remaining business-use basis before Form 8908", () => {
    const businessKey = makeBusinessFactKey("leasing");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "Leasing and track maintenance",
      grossReceipts: 50000,
      sellsGoods: false,
      materiallyParticipated: true,
      depreciation: {
        assets: [
          {
            description: "Manufactured home 7",
            placedInService: "2025-04-01",
            cost: 10000,
            recoveryClass: "residential_rental",
            method: "SL",
            convention: "MM",
          },
        ],
      },
    };
    // Form 8900 takes 40% of $15,000 = $6,000 off the $10,000 asset, leaving $4,000 < $5,000 Form 8908 credit.
    const track = row("self_employment", RAILROAD_TRACK_MAINTENANCE_KEY, {
      businessKey,
      classIIOrIIIRailroad: true,
      milesOwnedOrLeased: 2,
      expenditures: 15000,
      capitalized: [{ amount: 15000, asset: "Manufactured home 7" }],
    } satisfies RailroadTrackMaintenanceFactValue);
    const leased = homeWith(COMAL_HOME, {
      program: "manufactured_new_homes",
      certification: "zero_energy_ready",
      costIn: { kind: "business_asset", businessKey, asset: "Manufactured home 7" },
    });
    const out = evaluate(factsWith(leased, [row("self_employment", businessKey, business), track]));
    expect(isGap(out.field("form-3800", P3800))).toBe(true);
  });
});

describe("the tables", () => {
  const many = (count: number, certifiers: number) =>
    Array.from({ length: count }, (_, index) =>
      row("other", makeEnergyEfficientHomeFactKey(`lot-${index + 1}`), {
        ...homeOf(COMAL_HOME),
        address: { ...homeOf(COMAL_HOME).address, street: `${index + 1} Lot Lane` },
        certifier: { name: `Rater ${index % certifiers}`, state: "TX" },
        costIn: { kind: "rental", rentalKey: GRUENE_KEY, asset: "Gruene Crossing fourplex" },
      }),
    );

  it("Part III lists the first 20 homes only (part-iii-qualified-homes-addresses::b01)", () => {
    const out = evaluate(factsWith(noHomes, many(22, 2)));
    expect([out.line(L1A), out.line(ITEM_E)]).toEqual([22, 22]);
    expect(out.line("2.part3.20_qualified_home_street_address_col_a")).toBe("20 Lot Lane");
  });

  it("more than 38 certifiers make Part II a gap; items D and E still count them", () => {
    const out = evaluate(factsWith(noHomes, many(39, 39)));
    expect(isGap(out.field("form-8908", ROW1_NAME))).toBe(true);
    expect([out.line(ITEM_D), out.line(ITEM_E)]).toEqual([39, 39]);
  });
});

describe("line 7 rounding", () => {
  it("each K-1 rounds before the add, as Form 3800 Part V lists it", () => {
    const k1 = { ...buildersK1, boxes: [{ box: "15", code: "AM", amount: 7500.5 }] };
    const out = evaluate(factsWith({ [K1_KEY]: k1 }));
    expect(out.line(L7)).toBe(7501);
    expect(out.line(L8)).toBe(27501);
  });
});
