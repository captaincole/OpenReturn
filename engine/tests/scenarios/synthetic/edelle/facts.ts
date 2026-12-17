/*
 * A made-up single filer (README.md): every name, address and amount is
 * invented. Edelle had three rental buildings built on her own land in 2025
 * and leased every unit; the home facts are what she states from the leases
 * and the certificates of her energy raters, and no official form holds them.
 * The Schedule K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts).
 */

import {
  attachmentFactKey,
  makeEnergyEfficientHomeFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makePwaFacilityFactKey,
  makeRentalFactKey,
  RENTAL_KEYS,
  type EnergyEfficientHomeFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type PwaFacilityFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { NO_ALTERATIONS_STATEMENT } from "../../../../src/federal/7220/requiredAttachments.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const EDELLE_USER_ID = "edelle-synthetic";
export const EDELLE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-27T00:00:00Z";
const VERBAL = "Verbal, 2026-11-27";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: EDELLE_USER_ID,
  taxYear: EDELLE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const EDELLE = {
  firstName: "Edelle",
  lastName: "Marrowick",
  ssn: "400-00-8908",
  street: "905 Hueco Springs Loop",
  city: "New Braunfels",
  state: "TX",
  zip: "78132",
};

/* A full-time homebuilder who materially participates in her rentals: they are not passive. */
const professional = {
  owner: "taxpayer",
  personalUseDays: 0,
  activeParticipation: true,
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  tradeOrBusiness: true,
} as const;

const building = (description: string, placedInService: string, cost: number) => ({
  assets: [
    {
      description,
      placedInService,
      cost,
      recoveryClass: "residential_rental" as const,
      method: "SL" as const,
      convention: "MM" as const,
    },
  ],
});

export const COMAL_KEY = makeRentalFactKey("comal-bluff-house");
export const GRUENE_KEY = makeRentalFactKey("gruene-crossing-fourplex");
export const CYPRESS_KEY = makeRentalFactKey("cypress-mill-triplex");

export const COMAL_ASSET = "Comal Bluff house";
export const GRUENE_ASSET = "Gruene Crossing fourplex";
export const CYPRESS_ASSET = "Cypress Mill triplex";

/* Property A: a single-family house, leased from March 1. The cost is the building, before the credit. */
export const comalHouse: RentalFactValue = {
  ...professional,
  propertyType: "single_family",
  address: { street: "214 Comal Bluff Drive", city: "New Braunfels", state: "TX", zip: "78130" },
  fairRentalDays: 306,
  rentsReceived: 26000,
  expenses: { insurance: 1800, taxes: 6000 },
  depreciation: building(COMAL_ASSET, "2025-03-01", 360000),
};

/* Property B: a fourplex, every unit leased from May 1. */
export const grueneFourplex: RentalFactValue = {
  ...professional,
  propertyType: "multi_family",
  address: { street: "1180 Gruene Crossing", city: "New Braunfels", state: "TX", zip: "78130" },
  fairRentalDays: 245,
  rentsReceived: 60800,
  expenses: { insurance: 4400, taxes: 14000, utilities: 3000 },
  depreciation: building(GRUENE_ASSET, "2025-05-01", 1100000),
};

/* Property C: a triplex, every unit leased from August 1. */
export const cypressTriplex: RentalFactValue = {
  ...professional,
  propertyType: "multi_family",
  address: { street: "77 Cypress Mill Lane", city: "Seguin", state: "TX", zip: "78155" },
  fairRentalDays: 153,
  rentsReceived: 25500,
  expenses: { insurance: 2000, taxes: 6000 },
  depreciation: building(CYPRESS_ASSET, "2025-08-01", 780000),
};

const RATER = { name: "Hill Country Energy Raters LLC", state: "TX" };
const ZERH_VERIFIER = { name: "Lone Star ZERH Verification Inc", state: "TX" };
const BALCONES = { name: "Balcones Home Performance", state: "TX" };

const yesToEveryItem = {
  eligibleContractor: true,
  basisDuringConstruction: true,
  certifiedBeforeAcquisition: true,
  passive: false,
} as const;

const unit = (
  street: string,
  zip: string,
  city: string,
  rest: Omit<EnergyEfficientHomeFactValue, "address" | keyof typeof yesToEveryItem>,
): EnergyEfficientHomeFactValue => ({
  ...yesToEveryItem,
  address: { street, city, state: "TX", zip },
  ...rest,
});

const atComal = { kind: "rental", rentalKey: COMAL_KEY, asset: COMAL_ASSET } as const;
const atGruene = { kind: "rental", rentalKey: GRUENE_KEY, asset: GRUENE_ASSET } as const;
const atCypress = { kind: "rental", rentalKey: CYPRESS_KEY, asset: CYPRESS_ASSET } as const;

const singleFamily = { program: "residential_new_construction" } as const;
const multifamily = { program: "multifamily_new_construction" } as const;

/*
 * Eight homes: the house (line 1), the fourplex built with prevailing wages
 * (units 1 and 2 Energy Star, line 3; units 3 and 4 zero energy ready, line 4)
 * and the triplex built without them (unit A Energy Star, line 5; units B and
 * C zero energy ready, line 6). Unit A's certificate was reissued once.
 */
export const HOMES: ReadonlyArray<[string, EnergyEfficientHomeFactValue]> = [
  [
    "comal-bluff",
    unit("214 Comal Bluff Drive", "78130-4417", "New Braunfels", {
      ...singleFamily,
      certification: "energy_star",
      substantiallyCompletedOn: "2025-03-01",
      acquiredOn: "2025-03-01",
      certifier: RATER,
      costIn: atComal,
    }),
  ],
  ...[1, 2].map((unitNumber): [string, EnergyEfficientHomeFactValue] => [
    `gruene-unit-${unitNumber}`,
    unit(`1180 Gruene Crossing Unit ${unitNumber}`, "78130-5302", "New Braunfels", {
      ...multifamily,
      certification: "energy_star",
      prevailingWage: true,
      substantiallyCompletedOn: "2025-05-01",
      acquiredOn: "2025-05-01",
      certifier: RATER,
      costIn: atGruene,
    }),
  ]),
  ...[3, 4].map((unitNumber): [string, EnergyEfficientHomeFactValue] => [
    `gruene-unit-${unitNumber}`,
    unit(`1180 Gruene Crossing Unit ${unitNumber}`, "78130-5302", "New Braunfels", {
      ...multifamily,
      certification: "zero_energy_ready",
      prevailingWage: true,
      substantiallyCompletedOn: "2025-05-01",
      acquiredOn: "2025-05-01",
      certifier: ZERH_VERIFIER,
      costIn: atGruene,
    }),
  ]),
  [
    "cypress-unit-a",
    unit("77 Cypress Mill Lane Unit A", "78155-2208", "Seguin", {
      ...multifamily,
      certification: "energy_star",
      prevailingWage: false,
      substantiallyCompletedOn: "2025-08-01",
      acquiredOn: "2025-08-01",
      certifier: BALCONES,
      certificationModified: true,
      costIn: atCypress,
    }),
  ],
  ...["b", "c"].map((letter): [string, EnergyEfficientHomeFactValue] => [
    `cypress-unit-${letter}`,
    unit(`77 Cypress Mill Lane Unit ${letter.toUpperCase()}`, "78155-2208", "Seguin", {
      ...multifamily,
      certification: "zero_energy_ready",
      prevailingWage: false,
      substantiallyCompletedOn: "2025-08-01",
      acquiredOn: "2025-08-01",
      certifier: ZERH_VERIFIER,
      costIn: atCypress,
    }),
  ]),
];

/*
 * Form 7220 for each fourplex unit on line 3 or 4: "file a separate Form 7220
 * for each facility", a residence included (irs-7220-inst-2025::sec::purpose-of-form::b01).
 * Each lists its quarter of the framing crew's payroll in Part II (no Part III
 * for Form 8908), no corrections, no project labor agreement, and no
 * alterations or repairs after the lease began.
 */
export const GRUENE_UNITS = [1, 2, 3, 4] as const;
export const grueneUnitPwaKey = (unitNumber: number) =>
  makePwaFacilityFactKey(`gruene-unit-${unitNumber}`);
export const gruenePwa = (unitNumber: number): PwaFacilityFactValue => ({
  creditFactKey: makeEnergyEfficientHomeFactKey(`gruene-unit-${unitNumber}`),
  claimedOn: "8908",
  description: `Fourplex dwelling unit ${unitNumber}`,
  address: `1180 Gruene Crossing Unit ${unitNumber}, New Braunfels, TX 78130`,
  constructionBegan: "2024-06-03",
  placedInService: "2025-05-01",
  projectLaborAgreement: false,
  alterationsOrRepairs: false,
  wages: [
    {
      employer: "Gruene Framing Co",
      ein: "00-0089081",
      classification: "Carpenter",
      workers: 6,
      hours: 1_200,
      wages: 42_000,
      fringeBenefits: 8_400,
    },
  ],
  corrections: [],
});

export const BUILDERS_ID = "guadalupe-bend-builders";
export const BUILDERS_EIN = "00-0008908";

/*
 * The homebuilding partnership where Edelle is a limited partner who works
 * in the business full time (she materially participates): her share of its
 * ordinary income and of its energy efficient home credit for the homes it
 * sold (box 15 code AM). A limited partner's share is not self-employment
 * income, so box 14 is empty.
 */
export const buildersK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Guadalupe Bend Builders LP",
  entityEin: BUILDERS_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: 25,
  lossPercent: 25,
  capitalPercent: 25,
  boxes: [
    { box: "1", amount: 240000 },
    { box: "15", code: "AM", amount: 7500 },
  ],
};

const buildersHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 300000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: EDELLE_USER_ID, taxYear: EDELLE_TAX_YEAR, suffix, value });

const HOME_NOTE = `${VERBAL}: the lease and the energy rater's certificate of the unit.`;

export const edelleFacts: TaxFactRow[] = [
  idFact("name.first", EDELLE.firstName),
  idFact("name.last", EDELLE.lastName),
  idFact("ssn", EDELLE.ssn),
  idFact("dob", "05/14/1981"),
  idFact("address.street", EDELLE.street),
  idFact("address.city", EDELLE.city),
  idFact("address.state", EDELLE.state),
  idFact("address.zip", EDELLE.zip),
  idFact("occupation", "Homebuilder"),
  idFact("phone", "830-555-0189"),
  fact("rental", COMAL_KEY, comalHouse, `${VERBAL}: the lease, the bills and the builder's cost.`),
  fact(
    "rental",
    GRUENE_KEY,
    grueneFourplex,
    `${VERBAL}: the leases, the bills and the builder's cost.`,
  ),
  fact(
    "rental",
    CYPRESS_KEY,
    cypressTriplex,
    `${VERBAL}: the leases, the bills and the builder's cost.`,
  ),
  fact(
    "rental",
    RENTAL_KEYS.realEstateProfessional,
    true,
    `${VERBAL}: she builds homes full time.`,
  ),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${VERBAL}: no payments needing a 1099.`),
  ...HOMES.map(([slug, home]) =>
    fact("other", makeEnergyEfficientHomeFactKey(slug), home, HOME_NOTE),
  ),
  ...GRUENE_UNITS.flatMap((unitNumber) => [
    fact(
      "other",
      grueneUnitPwaKey(unitNumber),
      gruenePwa(unitNumber),
      `${VERBAL}: the framing contractor's certified payrolls.`,
    ),
    fact(
      "other",
      attachmentFactKey(NO_ALTERATIONS_STATEMENT, `gruene-unit-${unitNumber}`),
      { documentId: `edelle-7220-statement-${unitNumber}` },
      "Uploaded by Edelle: the signed statement of no alterations or repairs.",
    ),
  ]),
  fact(
    "k1",
    makePartnershipK1FactKey(BUILDERS_ID),
    buildersK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-guadalupe-bend-builders.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(BUILDERS_ID), buildersHolding, VERBAL),
];
