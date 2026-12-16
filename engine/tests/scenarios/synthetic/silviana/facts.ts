/*
 * A made-up single filer in Texas (README.md): every name, number and amount
 * is invented. No input documents: the solar business's amounts, the array and
 * its payroll records are her answers from the business's books, the fixed
 * asset record and the certified payrolls of her contractors.
 */

import {
  attachmentFactKey,
  makeBusinessFactKey,
  makeCreditRecaptureLineFactKey,
  makeInvestmentCreditPropertyFactKey,
  makePwaFacilityFactKey,
  type BusinessFactValue,
  type CreditRecaptureLineFactValue,
  type InvestmentCreditPropertyFactValue,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { NO_ALTERATIONS_STATEMENT } from "../../../../src/federal/7220/requiredAttachments.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const SILVIANA_USER_ID = "silviana-integration";
export const SILVIANA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-16T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SILVIANA_USER_ID,
  taxYear: SILVIANA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SILVIANA = {
  firstName: "Silviana",
  lastName: "Brehon",
  ssn: "400-00-7220",
  street: "418 Pecan Grove Lane",
  city: "San Marcos",
  state: "TX",
  zip: "78666",
};

const ARRAY_ADDRESS = "9100 Farm Road 621, San Marcos, TX 78666";
export const PROPERTY_KEY = makeInvestmentCreditPropertyFactKey("pecan-solar");
export const FACILITY_KEY = makePwaFacilityFactKey("pecan-solar");

// Her solar business sells the array's power to the local cooperative (made up).
const solarBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Solar electricity generation",
  code: "221114",
  name: "Pecan Grove Solar",
  address: { street: "9100 Farm Road 621", city: "San Marcos", state: "TX", zip: "78666" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 540000,
  expenses: {
    contractLabor: 42000,
    depreciation: 96000,
    insurance: 18000,
    repairs: 6000,
    taxesAndLicenses: 22000,
    utilities: 4000,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 2400000,
};

/*
 * Form 3468 Part VI section B: a 1.5 MW ac solar array, begun in 2024 and in
 * service in September 2025. It is not under 1 MW, so the 30% rate rests on
 * the prevailing wage and apprenticeship requirements (line 8b), which Form
 * 7220 shows.
 */
export const SOLAR: InvestmentCreditPropertyFactValue = {
  facility: {
    propertyType: "Solar",
    address: ARRAY_ADDRESS,
    coordinates: { latitude: 29.872215, longitude: -97.887431 },
    interconnectionProperty: false,
    constructionBegan: "2024-05-06",
    placedInService: "2025-09-15",
    expansionOfExistingFacility: false,
    netOutputUnder1Mw: "no",
    prevailingWage: "yes_48_48e",
    domesticContent: "no",
    energyCommunity: "no",
    lowIncome: "no",
    capacity: { solar: { dcKw: 1900, acKw: 1500 } },
  },
  credit: {
    part: "energy",
    investment: { property: { section: "solar", basis: 2400000, kind: "electricity_or_heat" } },
  },
  passive: false,
};

const EIN_GENERAL = "00-0072201";
const EIN_ELECTRIC = "00-0072202";

/*
 * Form 7220 for the array: three classifications in Part II, two in Part III,
 * and one correction in Part IV: one laborer was underpaid, paid back with
 * interest, and the $5,000 penalty is owed. Construction began in 2024, so 15%
 * of the 9,200 labor hours, 1,380, must be apprentice hours (section
 * 45(b)(8)(A)(ii)(III)); the apprentices worked 720 + 620 = 1,340, 40 short.
 * The labor hours test is over the whole facility: the 40 hours are on the
 * electrical contractor's row, whose apprentice left early.
 */
export const PWA: PwaFacilityFactValue = {
  creditFactKey: PROPERTY_KEY,
  claimedOn: "3468_part_vi",
  description: "1.5 MW ac ground-mounted solar array",
  address: ARRAY_ADDRESS,
  coordinates: { latitude: 29.872215, longitude: -97.887431 },
  constructionBegan: "2024-05-06",
  placedInService: "2025-09-15",
  projectLaborAgreement: false,
  alterationsOrRepairs: false,
  wages: [
    {
      employer: "Blanco River Builders LLC",
      ein: EIN_GENERAL,
      classification: "Laborer",
      workers: 6,
      hours: 4320,
      wages: 129600,
      fringeBenefits: 25920,
    },
    {
      employer: "Blanco River Builders LLC",
      ein: EIN_GENERAL,
      classification: "Operating Engineer",
      workers: 2,
      hours: 1280,
      wages: 51200.4,
      fringeBenefits: 11520.5,
    },
    {
      employer: "Hill Country Electric Inc",
      ein: EIN_ELECTRIC,
      classification: "Electrician",
      workers: 5,
      hours: 3600,
      wages: 165600,
      fringeBenefits: 39600,
    },
  ],
  apprentices: [
    {
      employer: "Blanco River Builders LLC",
      ein: EIN_GENERAL,
      classification: "Laborer",
      apprentices: 1,
      hours: 720,
      wages: 14400,
      fringeBenefits: 2880,
      hoursShort: 0,
    },
    {
      employer: "Hill Country Electric Inc",
      ein: EIN_ELECTRIC,
      classification: "Electrician",
      apprentices: 1,
      hours: 620,
      wages: 14880,
      fringeBenefits: 3720,
      hoursShort: 40,
    },
  ],
  corrections: [
    {
      employer: "Blanco River Builders LLC",
      ein: EIN_GENERAL,
      classification: "Laborer",
      workersWithPenalty: 1,
      correctionPayments: 1840,
      interest: 96.4,
    },
  ],
  goodFaithRequests: [],
};

/* Form 4255 line 1j: no Form 3468 Part VI credit in an earlier year; the line carries this year's penalties. */
const LINE_1J: CreditRecaptureLineFactValue = {
  creditClaimed: 0,
  nonElectiveCreditAppliedToTax: 0,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SILVIANA_USER_ID, taxYear: SILVIANA_TAX_YEAR, suffix, value });

export const silvianaFacts: TaxFactRow[] = [
  idFact("name.first", SILVIANA.firstName),
  idFact("name.last", SILVIANA.lastName),
  idFact("ssn", SILVIANA.ssn),
  idFact("dob", "07/22/1981"),
  idFact("address.street", SILVIANA.street),
  idFact("address.city", SILVIANA.city),
  idFact("address.state", SILVIANA.state),
  idFact("address.zip", SILVIANA.zip),
  idFact("occupation", "Solar developer"),
  idFact("phone", "512-555-0172"),
  fact(
    "self_employment",
    makeBusinessFactKey("pecan-solar"),
    solarBusiness,
    "Stated by Silviana, from the books.",
  ),
  fact("other", PROPERTY_KEY, SOLAR, "Stated by Silviana: fixed asset record."),
  fact("other", FACILITY_KEY, PWA, "Stated by Silviana: the contractors' certified payrolls."),
  fact(
    "other",
    attachmentFactKey(NO_ALTERATIONS_STATEMENT, "pecan-solar"),
    { documentId: "silviana-7220-statement" },
    "Uploaded by Silviana: the signed statement of no alterations or repairs.",
  ),
  fact(
    "other",
    makeCreditRecaptureLineFactKey("1j"),
    LINE_1J,
    "Stated by Silviana: no earlier-year Form 3468 credit.",
  ),
];
