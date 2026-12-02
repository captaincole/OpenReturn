/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * business, the rental and their depreciation answers are what Amathera states
 * from her books and her asset records; no official form holds them.
 */

import {
  EIC_KEYS,
  makeBusinessFactKey,
  makeRentalFactKey,
  RENTAL_KEYS,
  type ActivityDepreciation,
  type BusinessFactValue,
  type DepreciableAsset,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const AMATHERA_USER_ID = "amathera-synthetic";
export const AMATHERA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: AMATHERA_USER_ID,
  taxYear: AMATHERA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const AMATHERA = {
  firstName: "Amathera",
  lastName: "Quillane",
  ssn: "400-00-4562",
  street: "1840 Sagebrush Ridge Road",
  city: "Reno",
  state: "NV",
  zip: "89521",
};

/* Each 2025 asset acquired after January 19 takes the 40% election instead of 100% (irs-4562-inst-2025::sec::line-14::b02). */
const ACQUIRED_LATE = { acquiredAfterJanuary19: true, elected40PercentAllowance: true } as const;

/* Part III and Part II: the hauling business's 2025 assets other than listed property. */
const PART_III_ASSETS: DepreciableAsset[] = [
  {
    description: "Over-the-road tractor unit",
    placedInService: "2025-06-02",
    cost: 45000,
    recoveryClass: "3_year",
    method: "200DB",
    convention: "HY",
    acquiredAfterJanuary19: true,
    electedOutOfSpecialAllowance: true,
  },
  {
    description: "Dispatch workstation",
    placedInService: "2025-01-10",
    cost: 6000,
    recoveryClass: "5_year",
    method: "200DB",
    convention: "HY",
  },
  {
    description: "Utility trailer",
    placedInService: "2025-03-03",
    cost: 9000,
    recoveryClass: "5_year",
    method: "200DB",
    convention: "HY",
    section179Elected: 9000,
    ...ACQUIRED_LATE,
  },
  {
    description: "Forklift",
    placedInService: "2025-02-14",
    cost: 28000,
    recoveryClass: "7_year",
    method: "200DB",
    convention: "HY",
    section179Elected: 20000,
    ...ACQUIRED_LATE,
  },
  {
    description: "Office furniture",
    placedInService: "2025-05-20",
    cost: 12000,
    recoveryClass: "7_year",
    method: "200DB",
    convention: "HY",
    ...ACQUIRED_LATE,
  },
  {
    description: "Wheel loader used at the Ontario quarry",
    placedInService: "2025-04-07",
    cost: 60000,
    recoveryClass: "5_year",
    method: "SL",
    convention: "HY",
    ads: "required",
    adsRecoveryPeriod: 6,
  },
  {
    description: "Display sign leased to Washoe County",
    placedInService: "2025-07-01",
    cost: 4800,
    recoveryClass: "7_year",
    method: "SL",
    convention: "HY",
    ads: "required",
    adsRecoveryPeriod: "no_class_life",
  },
  {
    description: "Gravel storage warehouse",
    placedInService: "2025-08-12",
    cost: 320000,
    recoveryClass: "nonresidential_real",
    method: "SL",
    convention: "MM",
    ads: "elected",
    section263aInterest: 6000,
    section263aOther: 4000,
  },
  {
    description: "Rail spur grading",
    placedInService: "2025-09-03",
    cost: 24000,
    recoveryClass: "50_year",
    method: "SL",
    convention: "MM",
    ads: "elected",
  },
];

const VEHICLE = {
  listedProperty: true,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
} as const;

/* Part V: the listed property, vehicles first. */
const LISTED_ASSETS: DepreciableAsset[] = [
  {
    ...VEHICLE,
    description: "2025 Toyota Camry",
    placedInService: "2025-03-15",
    cost: 34000,
    businessUsePercent: 90,
    section179Elected: 3000,
    ...ACQUIRED_LATE,
    listedPropertyType: "passenger_automobile",
    vehicleUse: {
      businessMiles: 13500,
      commutingMiles: 0,
      personalMiles: 1500,
      availableOffDuty: true,
      usedByOwnerOrRelated: true,
      anotherVehicleAvailable: true,
    },
  },
  {
    ...VEHICLE,
    description: "2023 Ford F-150",
    placedInService: "2023-06-01",
    cost: 40000,
    businessUsePercent: 85,
    listedPropertyType: "truck_or_van",
    priorSpecialAllowance: 0,
    priorDepreciation: 17680,
    vehicleUse: {
      businessMiles: 17000,
      commutingMiles: 0,
      personalMiles: 3000,
      availableOffDuty: true,
      usedByOwnerOrRelated: true,
      anotherVehicleAvailable: true,
    },
  },
  {
    ...VEHICLE,
    description: "2025 Ram ProMaster van",
    placedInService: "2025-04-21",
    cost: 42000,
    ...ACQUIRED_LATE,
    listedPropertyType: "truck_or_van",
    providedToEmployees: true,
  },
  {
    ...VEHICLE,
    description: "2021 Honda Odyssey",
    placedInService: "2021-09-10",
    cost: 36000,
    businessUsePercent: 45,
    method: "SL",
    listedPropertyType: "passenger_automobile",
    priorDepreciation: 11340,
    qualifiedUseOver50InEarlierYear: false,
    vehicleUse: {
      businessMiles: 4500,
      commutingMiles: 1000,
      personalMiles: 4500,
      availableOffDuty: true,
      usedByOwnerOrRelated: true,
      anotherVehicleAvailable: true,
    },
  },
  {
    description: "Video production kit",
    placedInService: "2025-05-05",
    cost: 5000,
    businessUsePercent: 40,
    recoveryClass: "5_year",
    method: "SL",
    convention: "HY",
    listedProperty: true,
    listedPropertyType: "other",
    adsRecoveryPeriod: 5,
  },
];

const HAULING_DEPRECIATION: ActivityDepreciation = {
  assets: [...PART_III_ASSETS, ...LISTED_ASSETS],
  section179Carryover: 4500,
  section179BusinessIncome: 30000,
  section168f1Depreciation: 1200,
  otherDepreciation: 800,
  priorYearMacrs: 5400,
  generalAssetAccountElection: true,
  listedPropertyEvidence: true,
  listedPropertyEvidenceWritten: true,
  employerVehicleAnswers: {
    writtenPolicyNoPersonalUse: false,
    writtenPolicyCommutingOnly: true,
    allUseTreatedAsPersonal: false,
    moreThanFiveVehiclesWithRecords: false,
    qualifiedDemonstrationUse: false,
  },
  amortizedCosts: [
    {
      description: "Business start-up costs",
      beginsOn: "2025-01-02",
      amount: 18000,
      codeSection: "195",
      periodMonths: 180,
    },
  ],
  priorYearAmortization: 300,
};

export const HAULING_KEY = makeBusinessFactKey("quillane-hauling");

/* The hauling and site-work business (Schedule C). It sells no goods. */
export const hauling: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Aggregate hauling and site work",
  code: "484220",
  name: "Quillane Aggregate Hauling",
  address: { street: "6100 Mill Street", city: "Reno", state: "NV", zip: "89502" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  sellsGoods: false,
  grossReceipts: 402000,
  expenses: {
    wages: 180000,
    insurance: 24000,
    repairs: 30000,
    supplies: 18000,
    taxesAndLicenses: 22000,
    utilities: 9008,
  },
  depreciation: HAULING_DEPRECIATION,
  allInvestmentAtRisk: true,
  specifiedService: false,
  w2WagesPaid: 180000,
  qualifiedPropertyUbia: 0,
};

export const DUPLEX_KEY = makeRentalFactKey("lakeside-duplex");

/* A duplex leased from April 1, depreciated under ADS by election (Form 4562 line 20c). */
export const duplex: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "multi_family",
  address: { street: "322 Lakeside Drive", city: "Reno", state: "NV", zip: "89509" },
  fairRentalDays: 275,
  personalUseDays: 0,
  rentsReceived: 48000,
  expenses: { insurance: 1500, taxes: 4000, repairs: 1125 },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  depreciation: {
    assets: [
      {
        description: "Lakeside duplex building",
        placedInService: "2025-04-01",
        cost: 270000,
        recoveryClass: "residential_rental",
        method: "SL",
        convention: "MM",
        ads: "elected",
      },
    ],
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: AMATHERA_USER_ID, taxYear: AMATHERA_TAX_YEAR, suffix, value });

export const amatheraFacts: TaxFactRow[] = [
  idFact("name.first", AMATHERA.firstName),
  idFact("name.last", AMATHERA.lastName),
  idFact("ssn", AMATHERA.ssn),
  idFact("dob", "03/22/1977"),
  idFact("address.street", AMATHERA.street),
  idFact("address.city", AMATHERA.city),
  idFact("address.state", AMATHERA.state),
  idFact("address.zip", AMATHERA.zip),
  idFact("occupation", "Hauling contractor"),
  idFact("phone", "775-555-0162"),
  fact(
    "self_employment",
    HAULING_KEY,
    hauling,
    `${VERBAL}: the business's books and asset records.`,
  ),
  fact("rental", DUPLEX_KEY, duplex, `${VERBAL}: the duplex's lease and closing statement.`),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${VERBAL}: no payments needing a 1099.`),
  fact(
    "rental",
    RENTAL_KEYS.realEstateProfessional,
    false,
    `${VERBAL}: she runs the hauling business full time.`,
  ),
  // The no-child EIC questions: her rental income is investment income over the limit, but the engine asks first.
  fact("other", EIC_KEYS.nonresidentAlien, false, `${VERBAL}: U.S. citizen.`),
  fact("other", EIC_KEYS.mainHomeInUs, true, `${VERBAL}: lived in Reno all year.`),
  fact("other", EIC_KEYS.claimableAsDependent, false, `${VERBAL}: no one can claim her.`),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false, `${VERBAL}: she is 48.`),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, `${VERBAL}: never denied the credit.`),
  fact("other", EIC_KEYS.barredByIrs, false, `${VERBAL}: no IRS notice.`),
];
