/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 is its boxes, and the partnership's Form 8825 amounts are
 * the partnership's own stated answers (facts/kinds/entityRental.ts).
 */

import {
  ENTITY_RENTAL_ENTITY_KEY,
  makeEntityRentalPropertyFactKey,
  makeW2FactKey,
  type EntityRentalEntityValue,
  type EntityRentalPropertyValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GAIDAL_USER_ID = "gaidal-integration";
export const GAIDAL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GAIDAL_USER_ID,
  taxYear: GAIDAL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const GAIDAL = {
  firstName: "Gaidal",
  lastName: "Venncastle",
  ssn: "400-00-8825",
  street: "77 Larkspur Bend",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = { line1: GAIDAL.street, city: GAIDAL.city, state: GAIDAL.state, zip: GAIDAL.zip };

/* W-2 from a made-up employer: the return's only income of her own. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pecan Ridge Surveying Co",
  employerEin: "00-0008826",
  employerAddress: { line1: "1900 Caliche Way", city: "Austin", state: "TX", zip: "78741" },
  employee: { firstName: GAIDAL.firstName, lastName: GAIDAL.lastName, ssn: GAIDAL.ssn, address },
  box1: 84000,
  box2: 9500,
  box3: 84000,
  box4: 5208,
  box5: 84000,
  box6: 1218,
};

/* The partnership she manages: its header, its Form 4797 gain and three K-1s it received. */
const entity: EntityRentalEntityValue = {
  name: "Larkspur Bend Rentals LP",
  ein: "00-0008825",
  form4797RentalGain: 12450,
  passThroughSources: [
    { name: "Tallowmere Housing Partners", ein: "00-0018825", netRentalIncome: 4210.4 },
    { name: "Quillfeather Commercial LLC", ein: "00-0028825", netRentalIncome: -1830.15 },
    { name: "Venncastle Family Trust", ein: "00-0038825", netRentalIncome: 2600 },
  ],
};

type Property = [slug: string, value: EntityRentalPropertyValue];

const PROPERTIES: Property[] = [
  [
    "juniper-hollow",
    {
      address: "418 Juniper Hollow Rd, Austin, TX 78745",
      propertyType: 1,
      otherInformation: [{ code: "C" }],
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 24000,
      otherIncome: 150,
      expenses: {
        advertising: 120,
        autoAndTravel: 310.4,
        cleaningAndMaintenance: 640,
        commissions: 960,
        insurance: 1180,
        interest: 6420.55,
        legalAndProfessionalFees: 350,
        realEstateTaxes: 4870,
        repairs: 1215.4,
        utilities: 480,
        depreciation: 7272.73,
        otherDeductions: 210,
      },
    },
  ],
  [
    "mesquite-court",
    {
      address: "2210 Mesquite Ct, Units 1-4, Austin, TX 78723",
      propertyType: 2,
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 61200,
      otherIncome: 1840,
      expenses: {
        advertising: 450,
        autoAndTravel: 720,
        cleaningAndMaintenance: 3100,
        commissions: 2400,
        insurance: 3650,
        interest: 14980,
        legalAndProfessionalFees: 900,
        realEstateTaxes: 11320,
        repairs: 4875.5,
        utilities: 5260,
        wagesAndSalaries: 7800,
        depreciation: 15490,
        otherDeductions: 615,
      },
    },
  ],
  [
    "lake-travis-cabin",
    {
      address: "9 Cypress Landing, Lago Vista, TX 78645",
      propertyType: 3,
      fairRentalDays: 182,
      personalUseDays: 12,
      // A partnership: section 280A(a) sets no limit on its own expenses.
      expensesAfterSection280A: true,
      grossRents: 31850,
      otherIncome: 600,
      expenses: {
        advertising: 1325,
        autoAndTravel: 410,
        cleaningAndMaintenance: 4380,
        commissions: 3185,
        insurance: 2210,
        interest: 8120,
        legalAndProfessionalFees: 275,
        realEstateTaxes: 5340,
        repairs: 1960,
        utilities: 3415,
        wagesAndSalaries: 2600,
        depreciation: 9850,
        otherDeductions: 1120,
      },
    },
  ],
  [
    "south-congress-retail",
    {
      address: "1507 S Congress Ave, Suite B, Austin, TX 78704",
      propertyType: 4,
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 78000,
      otherIncome: 6200,
      expenses: {
        advertising: 300,
        autoAndTravel: 560,
        cleaningAndMaintenance: 5200,
        commissions: 3900,
        insurance: 6100,
        interest: 21450,
        legalAndProfessionalFees: 2750,
        realEstateTaxes: 18900,
        repairs: 3480,
        utilities: 2900,
        wagesAndSalaries: 4200,
        depreciation: 19230,
        otherDeductions: 860,
      },
    },
  ],
  [
    "pasture-lot",
    {
      address: "FM 1626 Tract 4, Manchaca, TX 78652",
      propertyType: 5,
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 4800,
      expenses: {
        advertising: 60,
        insurance: 240,
        legalAndProfessionalFees: 180,
        realEstateTaxes: 1960,
        repairs: 425,
      },
    },
  ],
  [
    "survey-office",
    {
      address: "1900 Caliche Way, Austin, TX 78741",
      propertyType: 7,
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 36000,
      expenses: {
        cleaningAndMaintenance: 1800,
        insurance: 2350,
        interest: 9760,
        legalAndProfessionalFees: 400,
        realEstateTaxes: 7120,
        repairs: 2210.75,
        utilities: 1340,
        depreciation: 8410,
        otherDeductions: 95,
      },
    },
  ],
  [
    "riverside-garage",
    {
      address: "640 E Riverside Dr, Austin, TX 78741",
      propertyType: 8,
      otherTypeDescription: "Parking garage",
      otherInformation: [{ code: "D", description: "New lighting and gates" }],
      fairRentalDays: 365,
      personalUseDays: 0,
      grossRents: 22800,
      otherIncome: 975,
      expenses: {
        advertising: 240,
        autoAndTravel: 180,
        cleaningAndMaintenance: 2650,
        commissions: 1140,
        insurance: 1900,
        interest: 4380,
        legalAndProfessionalFees: 325,
        realEstateTaxes: 3960,
        repairs: 3125,
        utilities: 2780,
        wagesAndSalaries: 9600,
        depreciation: 6240,
        otherDeductions: 430,
      },
    },
  ],
  [
    "oak-street-duplex",
    {
      address: "31 Oak St, Round Rock, TX 78664",
      propertyType: 2,
      otherInformation: [{ code: "G" }],
      fairRentalDays: 151,
      personalUseDays: 0,
      grossRents: 9450,
      otherIncome: 220,
      expenses: {
        advertising: 85,
        autoAndTravel: 140,
        cleaningAndMaintenance: 760,
        commissions: 9150,
        insurance: 690,
        interest: 2310,
        legalAndProfessionalFees: 1450,
        realEstateTaxes: 2140,
        repairs: 980,
        utilities: 610,
        depreciation: 2730,
        otherDeductions: 145,
      },
    },
  ],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GAIDAL_USER_ID, taxYear: GAIDAL_TAX_YEAR, suffix, value });

export const gaidalFacts: TaxFactRow[] = [
  idFact("name.first", GAIDAL.firstName),
  idFact("name.last", GAIDAL.lastName),
  idFact("ssn", GAIDAL.ssn),
  idFact("dob", "03/09/1979"),
  idFact("address.street", GAIDAL.street),
  idFact("address.city", GAIDAL.city),
  idFact("address.state", GAIDAL.state),
  idFact("address.zip", GAIDAL.zip),
  idFact("occupation", "Land Surveyor"),
  idFact("phone", "512-555-0188"),
  fact("wages", makeW2FactKey("pecan-ridge"), w2, "W-2 from Pecan Ridge Surveying Co."),
  fact(
    "rental",
    ENTITY_RENTAL_ENTITY_KEY,
    entity,
    "Verbal, 2026-11-28: the partnership's books, its Form 4797 and the three K-1s it received.",
  ),
  ...PROPERTIES.map(([slug, value]) =>
    fact(
      "rental",
      makeEntityRentalPropertyFactKey(slug),
      value,
      `Verbal, 2026-11-28: the partnership's 2025 ledger for ${value.address}.`,
    ),
  ),
];
