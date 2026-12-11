/*
 * The Form 3468 and Form 8911 credits that lower the basis of a Form 4562
 * asset (law audit 4562-F29). Source: 2025 Instructions for Form 4562,
 * Section B ("subtract any credits and deductions allocable to the
 * property"); Instructions for Form 8911, Basis Reduction; Instructions for
 * Form 3468, Part VI; sections 30C(e)(1), 50(c)(1) and 50(c)(3).
 */

import { describe, expect, it } from "vitest";
import {
  CLEAN_VEHICLE_KEYS,
  PRIOR_YEAR_KEYS,
  businessesOnReturn,
  makeBusinessFactKey,
  makeCleanVehicleFactKey,
  makeRentalFactKey,
  type BusinessFactValue,
  type CleanVehicleFactValue,
  type DepreciableAsset,
  type DepreciationAssetLink,
  type InvestmentCreditPropertyFactValue,
  type RefuelingPropertyFactValue,
  type RentalFactValue,
  type ScopedDepreciation,
} from "../../../../src/facts/index.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { resolve4562Info } from "../../../../src/federal/4562/resolveInfo.js";
import { resolveScheduleCInfo } from "../../../../src/federal/schedule-c/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../../src/federal/schedule-e/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const BUSINESS_KEY = makeBusinessFactKey("charging");
const CHARGER_KEY = "refueling_property.lot-charger";
const SOLAR_KEY = "investment_credit.property.roof-solar";

/* A $100,000 asset of 5-year property, half-year, elected out of the special allowance. */
const asset = (description: string): DepreciableAsset => ({
  description,
  placedInService: "2025-05-01",
  cost: 100000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  electedOutOfSpecialAllowance: true,
});

const business: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Parking garage",
  grossReceipts: 200000,
  sellsGoods: false,
  materiallyParticipated: true,
  depreciation: { assets: [asset("EV charger"), asset("Solar array")] },
};

/* A commercial charger, all business use, construction begun in 2022: 30% of $100,000 on line 16. */
const charger = (link?: DepreciationAssetLink): RefuelingPropertyFactValue => ({
  description: "Level 2 charger, parking lot",
  address: "1 Main St",
  placedInServiceDate: "2025-05-01",
  constructionBeganDate: "2022-06-01",
  eligibleCensusTract: true,
  censusTractGeoid: "06075010100",
  cost: 100000,
  businessUsePercent: 100,
  depreciationAsset: link,
});

/* A $100,000 geothermal property under 1 MW: a $30,000 energy credit, half of it off the basis. */
const solar = (link?: DepreciationAssetLink): InvestmentCreditPropertyFactValue => ({
  facility: {
    propertyType: "Geothermal",
    constructionBegan: "2024-06-01",
    placedInService: "2025-05-01",
    netOutputUnder1Mw: "yes",
    prevailingWage: "no",
    domesticContent: "no",
    energyCommunity: "no",
    lowIncome: "no",
  },
  credit: { part: "energy", investment: { property: { section: "geothermal", basis: 100000 } } },
  passive: false,
  depreciationAsset: link,
});

const rows = (extra: Array<{ key: string; value: unknown }>) => [
  { key: BUSINESS_KEY, value: business, category: "self_employment" },
  ...extra.map((each) => ({ ...each, category: "other" })),
];

const depreciationOf = (facts: ReturnType<typeof rows>) =>
  businessesOnReturn(facts, false).businesses[0].value.depreciation!;

const line19b = (facts: ReturnType<typeof rows>) =>
  form4562Figures(depreciationOf(facts)).line19.find((row) => row.row === "19b")?.deduction;

describe("4562-F29: a credit lowers the basis of the asset it names", () => {
  it("Form 8911: the $30,000 credit leaves $70,000, so line 19b takes $14,000 for the charger", () => {
    const facts = rows([
      { key: CHARGER_KEY, value: charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }) },
    ]);
    // $14,000 for the charger and $20,000 for the solar array, which names no credit.
    expect(line19b(facts)).toBe(34000);
  });

  it("Form 3468: half of the $30,000 energy credit, so the array's basis is $85,000", () => {
    const facts = rows([
      { key: SOLAR_KEY, value: solar({ activityKey: BUSINESS_KEY, asset: "Solar array" }) },
    ]);
    expect(line19b(facts)).toBe(37000);
  });

  it("3468-F2: $50,000 expensed under section 179 leaves a $50,000 credit basis, so the basis cut is $7,500", () => {
    /*
     * $100,000 asset with a $50,000 section 179 election and a $100,000 Form 3468 basis:
     * the credit is 30% of $50,000 = $15,000, half of it off the basis. Line 19b takes
     * 20% of $100,000 - $50,000 - $7,500 = $42,500, or $8,500.
     */
    const partial179Business: BusinessFactValue = {
      ...business,
      depreciation: {
        assets: [{ ...asset("Solar array"), section179Elected: 50000 }],
      },
    };
    const facts = [
      { key: BUSINESS_KEY, value: partial179Business, category: "self_employment" },
      {
        key: SOLAR_KEY,
        value: solar({ activityKey: BUSINESS_KEY, asset: "Solar array" }),
        category: "other",
      },
    ];
    const figures = form4562Figures(
      businessesOnReturn(facts, false).businesses[0]!.value.depreciation!,
    );
    expect(figures.gap).toBeUndefined();
    expect(figures.line19.find((row) => row.row === "19b")?.deduction).toBe(8500);
  });

  it("3468-F59: Form 3468 Part VII rehabilitation reduces Form 4562 basis by the full 20% credit determined, not 4%", () => {
    // 26 CFR § 1.47-7(e)(2) example: $200,000 QREs on a 39-year nonresidential building placed in service Jan 2025.
    const building: DepreciableAsset = {
      description: "Historic warehouse",
      placedInService: "2025-01-15",
      cost: 200000,
      recoveryClass: "nonresidential_real",
      method: "SL",
      convention: "MM",
      electedOutOfSpecialAllowance: true,
    };
    const rehab: InvestmentCreditPropertyFactValue = {
      facility: {
        propertyType: "Rehabilitation",
        constructionBegan: "2024-01-01",
        placedInService: "2025-01-15",
      },
      credit: {
        part: "rehabilitation",
        investment: {
          priorConservationDeduction: false,
          measuringPeriod: { begin: "2024-01-01", end: "2025-01-15" },
          adjustedBasis: 100000,
          expendituresInMeasuringPeriod: 200000,
          qualifiedExpenditures: 200000,
        },
      },
      passive: false,
      depreciationAsset: { activityKey: BUSINESS_KEY, asset: "Historic warehouse" },
    };
    const facts = [
      {
        key: BUSINESS_KEY,
        value: { ...business, depreciation: { assets: [building] } },
        category: "self_employment",
      },
      {
        key: "investment_credit.property.warehouse-rehab",
        value: rehab,
        category: "other",
      },
    ];
    const scoped = businessesOnReturn(facts, false).businesses[0]!.value
      .depreciation as ScopedDepreciation;
    // Full 20% credit determined = $40,000 (not 4% Year-1 share of $8,000).
    expect(scoped.assets?.[0]?.creditBasisReduction).toBe(40000);
    const figures = form4562Figures(scoped);
    // Depreciable basis = $200,000 - $40,000 = $160,000 on line 19j (nonresidential real property).
    expect(figures.line19.find((row) => row.row === "19j")?.basis).toBe(160000);
  });

  it("a property that names no asset: the business waits and the property fact is asked", () => {
    const facts = rows([{ key: CHARGER_KEY, value: charger() }]);
    const figures = form4562Figures(depreciationOf(facts));
    expect(figures.waits).toBe(true);
    expect(figures.line22).toBeUndefined();
    const info = resolve4562Info(makeResolverInputs({ facts, decisions: [] }));
    expect(info.missingInputs?.["form-4562"]).toEqual([CHARGER_KEY]);
  });

  it('"none": no asset of the return holds the property, and the bases stay', () => {
    const facts = rows([{ key: CHARGER_KEY, value: charger("none") }]);
    expect(line19b(facts)).toBe(40000);
  });

  it("8911-F3: electOut: true leaves the linked asset basis untouched and never waits", () => {
    const facts = rows([
      {
        key: CHARGER_KEY,
        value: { ...charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }), electOut: true },
      },
    ]);
    expect(line19b(facts)).toBe(40000);
    const unlinked = rows([{ key: CHARGER_KEY, value: { ...charger(), electOut: true } }]);
    expect(form4562Figures(depreciationOf(unlinked)).waits).toBe(false);
    expect(line19b(unlinked)).toBe(40000);
  });

  it("8911-F3: declined must_file_8911 or must_file_8911_schedule_a sets creditBasis.gap on Form 4562, Schedule C, and Schedule E", () => {
    const businessFacts = rows([
      { key: CHARGER_KEY, value: charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }) },
    ]);
    const creditGap = (depreciation: unknown) =>
      (depreciation as ScopedDepreciation | undefined)?.creditBasis?.gap;
    for (const key of [
      "decisions.scope.must_file_8911",
      "decisions.scope.must_file_8911_schedule_a",
    ]) {
      const inputs = makeResolverInputs({
        facts: businessFacts,
        decisions: [{ decisionKey: key, decision: false }],
      });
      const form4562 = resolve4562Info(inputs);
      expect(creditGap(form4562.form4562Activities?.[0]?.depreciation)).toContain(key);
      const scheduleC = resolveScheduleCInfo(inputs);
      expect(creditGap(scheduleC.businesses?.[0]?.depreciation)).toContain(key);
    }

    const rentalKey = makeRentalFactKey("lot-1");
    const rental: RentalFactValue = {
      owner: "taxpayer",
      propertyType: "commercial",
      address: { street: "1 Main St", city: "Spokane", state: "WA", zip: "99201" },
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 50_000,
      depreciation: { assets: [asset("EV charger")] },
    };
    const rentalFacts = [
      { key: rentalKey, value: rental, category: "rental" },
      {
        key: CHARGER_KEY,
        value: charger({ activityKey: rentalKey, asset: "EV charger" }),
        category: "other",
      },
    ];
    const rentalInputs = makeResolverInputs({
      facts: rentalFacts,
      decisions: [{ decisionKey: "decisions.scope.must_file_8911", decision: false }],
    });
    const scheduleE = resolveScheduleEInfo(rentalInputs);
    expect(creditGap(scheduleE.rentalProperties?.[0]?.value.depreciation)).toContain(
      "decisions.scope.must_file_8911",
    );
    const rental4562 = resolve4562Info(rentalInputs);
    expect(creditGap(rental4562.form4562Activities?.[0]?.depreciation)).toContain(
      "decisions.scope.must_file_8911",
    );
  });
});

describe("8936-F15 / 8936-schedule-a-F3: clean vehicle credits lower Form 4562 basis", () => {
  const VEHICLE_KEY = makeCleanVehicleFactKey("cargo-van");
  const evAsset = (overrides: Partial<DepreciableAsset> = {}): DepreciableAsset => ({
    description: "Cargo EV",
    placedInService: "2025-05-01",
    cost: 50000,
    recoveryClass: "5_year",
    method: "200DB",
    convention: "HY",
    electedOutOfSpecialAllowance: true,
    ...overrides,
  });
  const businessWith = (assets: DepreciableAsset[]): BusinessFactValue => ({
    owner: "taxpayer",
    activity: "Delivery",
    grossReceipts: 200000,
    sellsGoods: false,
    materiallyParticipated: true,
    depreciation: { assets, listedPropertyEvidence: true, listedPropertyEvidenceWritten: true },
  });
  const commercialEv = (link?: DepreciationAssetLink): CleanVehicleFactValue => ({
    modelYear: 2025,
    make: "Haulwell",
    model: "Cargo E",
    vin: "1HWCARGOE0S000001",
    placedInServiceDate: "2025-05-01",
    acquiredDate: "2025-04-20",
    kind: "commercial",
    acquiredForUse: true,
    depreciable: true,
    poweredByGasOrDiesel: false,
    grossVehicleWeightRating: 9000,
    basis: 50000,
    incrementalCost: 7500,
    depreciationAsset: link,
  });
  const newEv = (
    link?: DepreciationAssetLink,
    overrides: Partial<CleanVehicleFactValue> = {},
  ): CleanVehicleFactValue => ({
    modelYear: 2025,
    make: "Aurelle",
    model: "SUV",
    vin: "7AUESUV00S0000002",
    placedInServiceDate: "2025-05-01",
    acquiredDate: "2025-04-20",
    kind: "new",
    resoldWithin30Days: false,
    acquiredForUse: true,
    tentativeCredit: 7500,
    businessUsePercent: 100,
    depreciationAsset: link,
    ...overrides,
  });
  const usedEv = (
    link?: DepreciationAssetLink,
    overrides: Partial<CleanVehicleFactValue> = {},
  ): CleanVehicleFactValue => ({
    modelYear: 2022,
    make: "Pellam",
    model: "Strata EV",
    vin: "3PLMSTEV0NN000003",
    placedInServiceDate: "2025-05-01",
    acquiredDate: "2025-04-20",
    kind: "previously_owned",
    resoldWithin30Days: false,
    acquiredForUse: true,
    salesPrice: 20000,
    claimedUsedCreditInPrior3Years: false,
    depreciationAsset: link,
    ...overrides,
  });

  it("commercial § 45W credit reduces non-listed and listed Form 4562 basis by line 26 ($7,500 -> $42,500 -> $8,500 MACRS)", () => {
    const facts = [
      { key: BUSINESS_KEY, value: businessWith([evAsset()]), category: "self_employment" },
      {
        key: VEHICLE_KEY,
        value: commercialEv({ activityKey: BUSINESS_KEY, asset: "Cargo EV" }),
        category: "other",
      },
    ];
    const figures = form4562Figures(
      businessesOnReturn(facts, false).businesses[0]!.value.depreciation!,
    );
    expect(figures.line19.find((row) => row.row === "19b")?.deduction).toBe(8500);

    // Same for listed heavy SUV (Part V line 26).
    const listedFacts = [
      {
        key: BUSINESS_KEY,
        value: businessWith([
          evAsset({
            listedProperty: true,
            listedPropertyType: "heavy_suv",
            vehicleUse: {
              businessMiles: 10000,
              commutingMiles: 0,
              personalMiles: 0,
              availableOffDuty: false,
              usedByOwnerOrRelated: true,
              anotherVehicleAvailable: true,
            },
          }),
        ]),
        category: "self_employment",
      },
      {
        key: VEHICLE_KEY,
        value: commercialEv({ activityKey: BUSINESS_KEY, asset: "Cargo EV" }),
        category: "other",
      },
    ];
    const listedFiguresResult = form4562Figures(
      businessesOnReturn(listedFacts, false).businesses[0]!.value.depreciation!,
    );
    expect(listedFiguresResult.partV.rows26[0]?.basis).toBe(42500);
    expect(listedFiguresResult.partV.rows26[0]?.depreciation).toBe(8500);
  });

  it("new § 30D credit (claimed or transferred) reduces basis when 2024 MAGI settles eligibility, and guards circularity when 2024 MAGI is over", () => {
    const baseFacts = [
      { key: BUSINESS_KEY, value: businessWith([evAsset()]), category: "self_employment" },
      {
        key: VEHICLE_KEY,
        value: newEv({ activityKey: BUSINESS_KEY, asset: "Cargo EV" }),
        category: "other",
      },
    ];
    // 2024 MAGI under $150,000 single -> eligible regardless of 2025 AGI -> basis reduced by $7,500 -> $8,500 MACRS.
    const eligibleFacts = [
      ...baseFacts,
      { key: PRIOR_YEAR_KEYS.federalAgi, value: 120000, category: "estimated_payments" },
      { key: CLEAN_VEHICLE_KEYS.priorYearFilingStatus, value: "single", category: "other" },
    ];
    expect(
      form4562Figures(
        businessesOnReturn(eligibleFacts, false).businesses[0]!.value.depreciation!,
      ).line19.find((row) => row.row === "19b")?.deduction,
    ).toBe(8500);

    // Transferred credit (40% business use): basis reduced by 40% * $7,500 = $3,000 -> ($20,000 - $3,000) * 20% = $3,400.
    const transferredFacts = [
      {
        key: BUSINESS_KEY,
        value: businessWith([evAsset({ businessUsePercent: 40 })]),
        category: "self_employment",
      },
      {
        key: VEHICLE_KEY,
        value: newEv(
          { activityKey: BUSINESS_KEY, asset: "Cargo EV" },
          { businessUsePercent: 40, creditTransferredToDealer: 7500 },
        ),
        category: "other",
      },
      { key: PRIOR_YEAR_KEYS.federalAgi, value: 120000, category: "estimated_payments" },
      { key: CLEAN_VEHICLE_KEYS.priorYearFilingStatus, value: "single", category: "other" },
    ];
    expect(
      form4562Figures(
        businessesOnReturn(transferredFacts, false).businesses[0]!.value.depreciation!,
      ).line19.find((row) => row.row === "19b")?.deduction,
    ).toBe(3400);

    // 2024 MAGI over $150,000 -> eligibility depends on 2025 AGI (circular with Form 4562) -> creditBasis.gap.
    const circularFacts = [
      ...baseFacts,
      { key: PRIOR_YEAR_KEYS.federalAgi, value: 180000, category: "estimated_payments" },
      { key: CLEAN_VEHICLE_KEYS.priorYearFilingStatus, value: "single", category: "other" },
    ];
    const circular = form4562Figures(
      businessesOnReturn(circularFacts, false).businesses[0]!.value.depreciation!,
    );
    expect(circular.gap).toContain("MAGI");
  });

  it("previously owned § 25E credit reduces linked asset basis when 2024 MAGI settles eligibility", () => {
    const facts = [
      {
        key: BUSINESS_KEY,
        value: businessWith([evAsset({ cost: 20000, businessUsePercent: 50 })]),
        category: "self_employment",
      },
      {
        key: VEHICLE_KEY,
        value: usedEv({ activityKey: BUSINESS_KEY, asset: "Cargo EV" }),
        category: "other",
      },
      { key: PRIOR_YEAR_KEYS.federalAgi, value: 60000, category: "estimated_payments" },
      { key: CLEAN_VEHICLE_KEYS.priorYearFilingStatus, value: "single", category: "other" },
      { key: CLEAN_VEHICLE_KEYS.claimableAsDependent, value: false, category: "other" },
    ];
    // Business basis = $10,000; 50% of $4,000 credit = $2,000 reduction -> $8,000 * 20% = $1,600.
    expect(
      form4562Figures(
        businessesOnReturn(facts, false).businesses[0]!.value.depreciation!,
      ).line19.find((row) => row.row === "19b")?.deduction,
    ).toBe(1600);
  });

  it("guards unmodeled same-year disposition basis reduction and waits on an unlinked clean vehicle", () => {
    // Same-year disposition on linked asset -> creditBasis.gap.
    const disposedFacts = [
      {
        key: BUSINESS_KEY,
        value: businessWith([evAsset({ sameYearExit: "disposed" })]),
        category: "self_employment",
      },
      {
        key: VEHICLE_KEY,
        value: commercialEv({ activityKey: BUSINESS_KEY, asset: "Cargo EV" }),
        category: "other",
      },
    ];
    expect(
      form4562Figures(businessesOnReturn(disposedFacts, false).businesses[0]!.value.depreciation!)
        .gap,
    ).toContain("basis");

    // Unlinked commercial vehicle while a 2025 asset exists -> waits and asks for the vehicle fact.
    const unlinkedFacts = [
      { key: BUSINESS_KEY, value: businessWith([evAsset()]), category: "self_employment" },
      { key: VEHICLE_KEY, value: commercialEv(), category: "other" },
    ];
    const unlinked = form4562Figures(
      businessesOnReturn(unlinkedFacts, false).businesses[0]!.value.depreciation!,
    );
    expect(unlinked.waits).toBe(true);
    expect(
      resolve4562Info(makeResolverInputs({ facts: unlinkedFacts, decisions: [] })).missingInputs?.[
        "form-4562"
      ],
    ).toContain(VEHICLE_KEY);

    // depreciationAsset: "none" -> Form 4562 leaves the asset basis untouched.
    const noneFacts = [
      { key: BUSINESS_KEY, value: businessWith([evAsset()]), category: "self_employment" },
      { key: VEHICLE_KEY, value: commercialEv("none"), category: "other" },
    ];
    expect(
      form4562Figures(
        businessesOnReturn(noneFacts, false).businesses[0]!.value.depreciation!,
      ).line19.find((row) => row.row === "19b")?.deduction,
    ).toBe(10000);
  });
});
