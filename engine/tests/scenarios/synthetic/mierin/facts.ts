/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * No input documents: the W-2 is its boxes as stated, and the rentals, the
 * sales of rental furnishings and last year's Form 8582 carryovers are her
 * answers.
 */

import {
  makeBusinessPropertySaleFactKey,
  makeRentalFactKey,
  makeW2FactKey,
  RENTAL_KEYS,
  SECTION_1231_KEYS,
  type BusinessPropertySaleFactValue,
  type RentalFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MIERIN_USER_ID = "mierin-synthetic";
export const MIERIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const MIERIN = {
  taxpayer: { firstName: "Mierin", lastName: "Talvane", ssn: "400-00-8582" },
  street: "1418 Bayshore Crest Drive",
  city: "Tampa",
  state: "FL",
  zip: "33606",
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MIERIN_USER_ID,
  taxYear: MIERIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MIERIN_USER_ID, taxYear: MIERIN_TAX_YEAR, suffix, value });

const address = { line1: MIERIN.street, city: MIERIN.city, state: MIERIN.state, zip: MIERIN.zip };

const mierinW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Shadow Coast Software Inc",
  employerEin: "00-0008582",
  employerAddress: { line1: "400 Channelside Drive", city: "Tampa", state: "FL", zip: "33602" },
  employee: { ...MIERIN.taxpayer, address },
  box1: 142000,
  box2: 21500,
  box3: 142000,
  box4: 8804,
  box5: 142000,
  box6: 2059,
};

const rental = { fairRentalDays: 365, personalUseDays: 0, allInvestmentAtRisk: true };
const notBusiness = { qualifiedBusiness: false, tradeOrBusiness: false };

/* A: a duplex she manages herself (active participation): a profit of $6,000. */
const duplex: RentalFactValue = {
  ...rental,
  ...notBusiness,
  propertyType: "multi_family",
  address: { street: "22 Palmetto Row", city: "Tampa", state: "FL", zip: "33603" },
  rentsReceived: 30000,
  expenses: {
    insurance: 2000,
    mortgageInterest: 12000,
    repairs: 2500,
    taxes: 4500,
    depreciationOrDepletion: 3000,
  },
  activeParticipation: true,
};

/*
 * B: a condo in a resort rental pool; the manager makes every decision, so she
 * does not actively participate (Part V). A loss of $9,000 and a $3,000
 * carryover.
 */
const condo: RentalFactValue = {
  ...rental,
  ...notBusiness,
  propertyType: "single_family",
  address: { street: "9 Gulfview Terrace, Unit 4C", city: "Clearwater", state: "FL", zip: "33767" },
  rentsReceived: 14000,
  expenses: {
    insurance: 1500,
    managementFees: 4200,
    mortgageInterest: 9800,
    taxes: 3500,
    depreciationOrDepletion: 4000,
  },
  activeParticipation: false,
  priorYearUnallowedLoss: 3000,
};

/*
 * C: a cottage rented through the same manager (Part V). A profit of $2,000
 * and a $1,500 carryover.
 */
const cottage: RentalFactValue = {
  ...rental,
  ...notBusiness,
  propertyType: "single_family",
  address: { street: "71 Heron Lane", city: "Dunedin", state: "FL", zip: "34698" },
  rentsReceived: 12000,
  expenses: { insurance: 900, managementFees: 3600, taxes: 2500, depreciationOrDepletion: 3000 },
  activeParticipation: false,
  priorYearUnallowedLoss: 1500,
};

const DUPLEX = makeRentalFactKey("palmetto-duplex");
const CONDO = makeRentalFactKey("gulfview-condo");
const COTTAGE = makeRentalFactKey("heron-cottage");

/* Furnishings sold in 2025, each with the rental that used it. */
const sales: Array<[string, BusinessPropertySaleFactValue]> = [
  [
    // Held over a year, sold at a gain under its depreciation: Part III, all recapture (Part II).
    "duplex-washer-dryer",
    {
      description: "Washer and dryer",
      kind: "section_1245",
      dateAcquired: "2020-03-02",
      dateSold: "2025-05-01",
      grossSalesPrice: 2600,
      costOrOtherBasis: 3000,
      depreciationAllowed: 2400,
      rentalId: "palmetto-duplex",
    },
  ],
  [
    // Held over a year, sold at a loss: Part I, line 2.
    "condo-furniture",
    {
      description: "Condo furniture",
      kind: "section_1245",
      dateAcquired: "2019-06-03",
      dateSold: "2025-08-15",
      grossSalesPrice: 500,
      costOrOtherBasis: 6000,
      depreciationAllowed: 4000,
      rentalId: "gulfview-condo",
    },
  ],
  [
    // Held one year or less, sold at a loss: Part II, line 10.
    "condo-television",
    {
      description: "Television",
      kind: "section_1245",
      dateAcquired: "2025-02-03",
      dateSold: "2025-11-14",
      grossSalesPrice: 1200,
      costOrOtherBasis: 2400,
      depreciationAllowed: 400,
      rentalId: "gulfview-condo",
    },
  ],
  [
    // Held over a year, sold at a loss: Part I, line 2.
    "cottage-furniture",
    {
      description: "Cottage furniture",
      kind: "section_1245",
      dateAcquired: "2018-04-09",
      dateSold: "2025-09-30",
      grossSalesPrice: 400,
      costOrOtherBasis: 7000,
      depreciationAllowed: 3600,
      rentalId: "heron-cottage",
    },
  ],
];

const VERBAL = "Verbal, 2026-11-29";

export const mierinFacts: TaxFactRow[] = [
  idFact("name.first", MIERIN.taxpayer.firstName),
  idFact("name.last", MIERIN.taxpayer.lastName),
  idFact("ssn", MIERIN.taxpayer.ssn),
  idFact("dob", "02/14/1979"),
  idFact("address.street", MIERIN.street),
  idFact("address.city", MIERIN.city),
  idFact("address.state", MIERIN.state),
  idFact("address.zip", MIERIN.zip),
  idFact("occupation", "Software architect"),
  idFact("phone", "813-555-0185"),
  fact("wages", makeW2FactKey("shadow-coast"), mierinW2, "W-2 from Shadow Coast Software Inc."),
  fact("rental", DUPLEX, duplex, `${VERBAL}: rents and expenses.`),
  fact("rental", CONDO, condo, `${VERBAL}: rents, expenses and her 2024 Form 8582 Part VII.`),
  fact("rental", COTTAGE, cottage, `${VERBAL}: rents, expenses and her 2024 Form 8582 Part VII.`),
  fact("rental", RENTAL_KEYS.realEstateProfessional, false, `${VERBAL}: she works full time.`),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${VERBAL}: no payments needing a 1099.`),
  ...sales.map(([slug, value]) =>
    fact(
      "other",
      makeBusinessPropertySaleFactKey(slug),
      value,
      `${VERBAL}: sale receipt and her depreciation schedule.`,
    ),
  ),
  fact(
    "other",
    SECTION_1231_KEYS.nonrecapturedLosses,
    0,
    `${VERBAL}: no section 1231 losses in 2020–2024.`,
  ),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: employer plan all year.`,
  ),
];
