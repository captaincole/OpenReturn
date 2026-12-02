/*
 * A made-up household employer in Reno, Nevada (README.md): every name and
 * amount is invented. No input documents: the facts are the boxes as the W-2s
 * would print them, and the answers Geofram states for Schedule H Part II.
 */

import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  makeHouseholdEmployeeFactKey,
  makeHouseholdFutaEmployeeFactKey,
  makeStateUnemploymentFactKey,
  makeW2FactKey,
  type HouseholdEmployeeFactValue,
  type HouseholdFutaEmployeeFactValue,
  type StateUnemploymentFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GEOFRAM_USER_ID = "geofram-integration";
export const GEOFRAM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GEOFRAM_USER_ID,
  taxYear: GEOFRAM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const GEOFRAM = {
  firstName: "Geofram",
  lastName: "Valdane",
  ssn: "400-00-1044",
  street: "2280 Juniper Ridge Court",
  city: "Reno",
  state: "NV",
  zip: "89523",
};

const address = {
  line1: GEOFRAM.street,
  city: GEOFRAM.city,
  state: GEOFRAM.state,
  zip: GEOFRAM.zip,
};

/* The EIN Geofram uses as a household employer (made up). */
const HOUSEHOLD_EIN = "00-0001045";

// Geofram's own W-2 (made up): wages over $200,000, so Form 8959 files too.
const ownW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Meadows Analytics Inc",
  employerEin: "00-0001044",
  employerAddress: { line1: "50 West Liberty Street", city: "Reno", state: "NV", zip: "89501" },
  employee: { firstName: GEOFRAM.firstName, lastName: GEOFRAM.lastName, ssn: GEOFRAM.ssn, address },
  box1: 420000,
  box2: 190000,
  box3: 176100,
  box4: 10918.2,
  box5: 420000,
  box6: 8070,
};

// The estate manager at the Reno house: over $200,000 in cash wages (lines 5 and 6), income tax withheld.
const estateManager: HouseholdEmployeeFactValue = {
  employeeName: "Marisol Quenby",
  employerEin: HOUSEHOLD_EIN,
  box1: 215000,
  box2: 38000,
  box3: 176100,
  box4: 10918.2,
  box5: 215000,
  box6: 3252.5,
};

// The caretaker of the cabin on the California side of Lake Tahoe.
const caretaker: HouseholdEmployeeFactValue = {
  employeeName: "Teodor Lisk",
  employerEin: HOUSEHOLD_EIN,
  box1: 24000,
  box3: 24000,
  box4: 1488,
  box5: 24000,
  box6: 348,
};

const futa = (employeeName: string, cashWages: number): HouseholdFutaEmployeeFactValue => ({
  employeeName,
  cashWages,
  familyMemberExempt: false,
});

// Nevada: the estate manager's first $41,800 and the babysitter's $1,900; some paid after April 15.
const nevada: StateUnemploymentFactValue = {
  state: "NV",
  taxableWages: 43700,
  experienceRate: { rate: 0.0295, from: "2025-01-01", to: "2025-12-31" },
  contributionsPaid: 900,
  contributionsPaidLate: 389.15,
};

// California, a credit reduction state for 2025: the caretaker's first $7,000.
const california: StateUnemploymentFactValue = {
  state: "CA",
  taxableWages: 7000,
  experienceRate: { rate: 0.034, from: "2025-01-01", to: "2025-12-31" },
  contributionsPaid: 238,
  futaWagesInState: 7000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GEOFRAM_USER_ID, taxYear: GEOFRAM_TAX_YEAR, suffix, value });

const household = "household_employment";

export const geoframFacts: TaxFactRow[] = [
  idFact("name.first", GEOFRAM.firstName),
  idFact("name.last", GEOFRAM.lastName),
  idFact("ssn", GEOFRAM.ssn),
  idFact("dob", "07/14/1979"),
  idFact("address.street", GEOFRAM.street),
  idFact("address.city", GEOFRAM.city),
  idFact("address.state", GEOFRAM.state),
  idFact("address.zip", GEOFRAM.zip),
  idFact("occupation", "Data scientist"),
  idFact("phone", "775-555-0144"),
  fact(
    "wages",
    makeW2FactKey("truckee-meadows-analytics"),
    ownW2,
    "W-2 from Truckee Meadows Analytics.",
  ),
  fact(
    household,
    makeHouseholdEmployeeFactKey("marisol-quenby"),
    estateManager,
    "W-2 Geofram issued to Marisol Quenby.",
  ),
  fact(
    household,
    makeHouseholdEmployeeFactKey("teodor-lisk"),
    caretaker,
    "W-2 Geofram issued to Teodor Lisk.",
  ),
  fact(
    household,
    HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter,
    true,
    "Stated by Geofram: over $1,000 in cash wages every quarter of 2024 and 2025.",
  ),
  fact(
    household,
    makeHouseholdFutaEmployeeFactKey("marisol-quenby"),
    futa("Marisol Quenby", 215000),
    "Stated by Geofram: cash wages paid in 2025; not a relative.",
  ),
  fact(
    household,
    makeHouseholdFutaEmployeeFactKey("teodor-lisk"),
    futa("Teodor Lisk", 24000),
    "Stated by Geofram: cash wages paid in 2025; not a relative.",
  ),
  fact(
    household,
    makeHouseholdFutaEmployeeFactKey("pella-arno"),
    futa("Pella Arno", 1900),
    "Stated by Geofram: a 16-year-old student babysitter, $1,900 in cash; no W-2 was required.",
  ),
  fact(
    household,
    makeStateUnemploymentFactKey("nevada"),
    nevada,
    "Stated by Geofram from the Nevada rate notice and payment records.",
  ),
  fact(
    household,
    makeStateUnemploymentFactKey("california"),
    california,
    "Stated by Geofram from the California rate notice and payment records.",
  ),
  fact(
    household,
    HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime,
    false,
    "Stated by Geofram: part of the Nevada contributions was paid in May 2026.",
  ),
  fact(
    household,
    HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable,
    true,
    "Stated by Geofram: every FUTA wage was also taxable for state unemployment tax.",
  ),
];
