/*
 * A made-up single owner of a print shop and half of a warehouse (README.md):
 * every name, address and amount is invented. No input documents: the
 * building facts are what Niall states from the qualified individuals'
 * certifications, the energy models, the cost records and the ownership
 * agreement, which no official form holds.
 */

import {
  attachmentFactKey,
  makeBusinessFactKey,
  makeEnergyEfficientBuildingFactKey,
  makeEstimatedTaxPaymentFactKey,
  makePwaFacilityFactKey,
  makeRentalFactKey,
  RENTAL_KEYS,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type EnergyEfficientBuildingFactValue,
  type PwaFacilityFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { NO_ALTERATIONS_STATEMENT } from "../../../../src/federal/7220/requiredAttachments.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NIALL_USER_ID = "niall-synthetic";
export const NIALL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NIALL_USER_ID,
  taxYear: NIALL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NIALL = {
  firstName: "Niall",
  lastName: "Corrigarde",
  ssn: "400-00-7205",
  street: "2280 Juniper Ridge Court",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

export const PRINT_SHOP_KEY = makeBusinessFactKey("sierra-press-works");
export const WAREHOUSE_KEY = makeRentalFactKey("truckee-flats-warehouse");

/* The 2025 assets that hold the cost of each building's energy efficient property. */
export const HVAC_ASSET = "Print shop HVAC and interior lighting";
export const WAREHOUSE_ASSET = "Warehouse interior lighting (50% share)";

/*
 * The print shop: commercial printing, no goods held for sale (jobs are
 * printed to order). Its building's new HVAC and lighting is a 2025 asset at
 * cost, before the section 179D deduction lowers it.
 */
export const printShop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Commercial printing",
  code: "323100",
  name: "Sierra Press Works",
  address: { street: "615 Glendale Avenue", city: "Sparks", state: "NV", zip: "89431" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 520_000,
  expenses: {
    insurance: 9_000,
    repairs: 8_000,
    supplies: 60_000,
    taxesAndLicenses: 12_000,
    utilities: 18_000,
    wages: 210_000,
  },
  depreciation: {
    assets: [
      {
        description: HVAC_ASSET,
        placedInService: "2025-05-15",
        cost: 180_000,
        recoveryClass: "nonresidential_real",
        method: "SL",
        convention: "MM",
      },
    ],
    priorYearMacrs: 14_500,
  },
  specifiedService: false,
  w2WagesPaid: 210_000,
  qualifiedPropertyUbia: 900_000,
};

/*
 * Niall owns half of a leased warehouse with a cousin; the amounts are his
 * half. Its new interior lighting is a 2025 asset (his share of the cost).
 * He actively participates; it is not a trade or business for the QBI deduction.
 */
export const warehouse: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "commercial",
  address: { street: "1450 Truckee Flats Road", city: "Reno", state: "NV", zip: "89502" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 48_000,
  expenses: { insurance: 2_400, taxes: 6_000 },
  depreciation: {
    assets: [
      {
        description: WAREHOUSE_ASSET,
        placedInService: "2025-08-01",
        cost: 9_000,
        recoveryClass: "nonresidential_real",
        method: "SL",
        convention: "MM",
      },
    ],
    priorYearMacrs: 7_200,
  },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  tradeOrBusiness: false,
};

const certifier = (name: string, date: string) => ({
  name,
  date,
  employer: "Great Basin Building Performance PLLC",
  address: "88 Kietzke Lane, Reno, NV 89502",
});

/*
 * Row A: the print shop's HVAC and lighting (EECBP), 41.37% energy savings,
 * installed with prevailing wages and registered apprentices.
 */
export const printShopBuilding: EnergyEfficientBuildingFactValue = {
  claimant: "owner",
  building: {
    name: "Print shop",
    street: "615 Glendale Ave",
    city: "Sparks",
    state: "NV",
    zip: "89431",
  },
  placedInService: "2025-05-15",
  retrofitPlan: false,
  savingsPercent: 41.37,
  increasedAmountCriteriaMet: true,
  installationBegan: "2025-02-03",
  squareFootage: 12_000,
  priorDeductions: 0,
  cost: 180_000,
  certifier: certifier("Maren Ostrowe, PE", "2025-09-12"),
  deductionOn: { kind: "business", businessKey: PRINT_SHOP_KEY, asset: HVAC_ASSET },
};

/*
 * Row B: the warehouse lighting (EECBP), 30% savings, no prevailing wage
 * statement. A former owner deducted $12,000 for the building in 2023, and
 * Niall owns half of it.
 */
export const warehouseBuilding: EnergyEfficientBuildingFactValue = {
  claimant: "owner",
  building: { street: "1450 Truckee Flats Rd", city: "Reno", state: "NV", zip: "89502" },
  placedInService: "2025-08-01",
  retrofitPlan: false,
  savingsPercent: 30,
  increasedAmountCriteriaMet: false,
  squareFootage: 20_000,
  priorDeductions: 12_000,
  cost: 9_000,
  ownershipPercent: 50,
  certifier: certifier("Maren Ostrowe, PE", "2025-10-03"),
  deductionOn: { kind: "rental", rentalKey: WAREHOUSE_KEY, asset: WAREHOUSE_ASSET },
};

/*
 * Row C: the print shop's older annex, retrofit property (EEBRP) placed in
 * service in March 2024 under a qualified retrofit plan; the final
 * certification in June 2025 shows a 33.10% energy use intensity reduction.
 * Its adjusted basis is $2,500, below the potential deduction.
 */
export const annexRetrofit: EnergyEfficientBuildingFactValue = {
  claimant: "owner",
  building: {
    name: "Annex",
    street: "619 Glendale Ave",
    city: "Sparks",
    state: "NV",
    zip: "89431",
  },
  placedInService: "2024-03-11",
  retrofitPlan: true,
  savingsPercent: 33.1,
  increasedAmountCriteriaMet: false,
  squareFootage: 5_000,
  priorDeductions: 0,
  cost: 2_500,
  certifier: certifier("Tobin Achterberg, AIA", "2025-06-20"),
  deductionOn: { kind: "business", businessKey: PRINT_SHOP_KEY },
};

export const BUILDINGS: ReadonlyArray<[string, EnergyEfficientBuildingFactValue]> = [
  ["sierra-press-works", printShopBuilding],
  ["truckee-flats-warehouse", warehouseBuilding],
  ["sierra-press-annex", annexRetrofit],
];

/*
 * Form 7220 for row A, which claims the increased amount: its installation
 * began in February 2025, after January 28, 2023, so column 1(d) rests on the
 * prevailing wage and apprenticeship requirements. One classification in Part
 * II and one in Part III; the apprentice worked 260 of the 1,600 labor hours,
 * more than the 15% required, so column (h) is 0. No corrections, no good faith
 * requests, no project labor agreement, and no alterations or repairs after
 * the property was placed in service.
 */
export const PRINT_SHOP_PWA_KEY = makePwaFacilityFactKey("sierra-press-works");
const HVAC_CONTRACTOR = {
  employer: "Truckee Mechanical LLC",
  ein: "00-0072051",
  classification: "Sheet Metal Worker",
};
export const printShopPwa: PwaFacilityFactValue = {
  creditFactKey: makeEnergyEfficientBuildingFactKey("sierra-press-works"),
  claimedOn: "7205",
  description: "Print shop HVAC and interior lighting",
  address: "615 Glendale Ave, Sparks, NV 89431",
  constructionBegan: "2025-02-03",
  placedInService: "2025-05-15",
  projectLaborAgreement: false,
  alterationsOrRepairs: false,
  wages: [{ ...HVAC_CONTRACTOR, workers: 4, hours: 1_600, wages: 72_000, fringeBenefits: 16_000 }],
  apprentices: [
    {
      ...HVAC_CONTRACTOR,
      apprentices: 1,
      hours: 260,
      wages: 7_800,
      fringeBenefits: 1_560,
      hoursShort: 0,
    },
  ],
  corrections: [],
  goodFaithRequests: [],
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 6_000 }],
  ["2025-06", { date: "2025-06-16", amount: 6_000 }],
  ["2025-09", { date: "2025-09-15", amount: 6_000 }],
  ["2026-01", { date: "2026-01-15", amount: 6_000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NIALL_USER_ID, taxYear: NIALL_TAX_YEAR, suffix, value });

const BUILDING_NOTE = `${VERBAL}: the certification, the energy model, the cost records and the ownership agreement.`;

export const niallFacts: TaxFactRow[] = [
  idFact("name.first", NIALL.firstName),
  idFact("name.last", NIALL.lastName),
  idFact("ssn", NIALL.ssn),
  idFact("dob", "03/02/1976"),
  idFact("address.street", NIALL.street),
  idFact("address.city", NIALL.city),
  idFact("address.state", NIALL.state),
  idFact("address.zip", NIALL.zip),
  idFact("occupation", "Print shop owner"),
  idFact("phone", "775-555-0172"),
  fact("self_employment", PRINT_SHOP_KEY, printShop, `${VERBAL}: the print shop's 2025 books.`),
  fact(
    "rental",
    WAREHOUSE_KEY,
    warehouse,
    `${VERBAL}: the lease, the bills and his half of the cost.`,
  ),
  fact("rental", RENTAL_KEYS.realEstateProfessional, false, `${VERBAL}: he runs a print shop.`),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${VERBAL}: no payments needing a 1099.`),
  ...BUILDINGS.map(([slug, value]) =>
    fact("other", makeEnergyEfficientBuildingFactKey(slug), value, BUILDING_NOTE),
  ),
  fact(
    "other",
    PRINT_SHOP_PWA_KEY,
    printShopPwa,
    `${VERBAL}: the contractor's certified payrolls.`,
  ),
  fact(
    "other",
    attachmentFactKey(NO_ALTERATIONS_STATEMENT, "sierra-press-works"),
    { documentId: "niall-7220-statement" },
    "Uploaded by Niall: the signed statement of no alterations or repairs.",
  ),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
