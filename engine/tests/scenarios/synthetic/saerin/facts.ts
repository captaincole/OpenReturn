/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents. A made-up wildfire in January 2026 burned their home
 * in Paradise; they now rent in Chico. They file their 2025 return after
 * California's postponement ended and before the federal one did, so they
 * attach FTB 3872. Every name, number, address and disaster is invented. No
 * fact has a document: the request's answers are stated.
 */

import {
  CA_DISASTER_RELIEF_CATEGORY,
  CA_DISASTER_RELIEF_KEY,
  SPOUSE_KEYS,
  makeW2FactKey,
  type CaDisasterReliefFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const SAERIN_USER_ID = "saerin-synthetic";
export const SAERIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2245 Larkspur Ave", city: "Chico", state: "CA", zip: "95926" };
const TAXPAYER = { firstName: "Saerin", lastName: "Halloway", ssn: "400-00-0871" };
const SPOUSE = { firstName: "Teodor", lastName: "Halloway", ssn: "400-00-0872" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SAERIN_USER_ID,
  taxYear: SAERIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SAERIN_USER_ID, taxYear: SAERIN_TAX_YEAR, suffix, value });

const schoolW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Feather Ridge Unified School District",
  employerEin: "12-3456871",
  employerAddress: { line1: "600 Bille Rd", city: "Paradise", state: "CA", zip: "95969" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 84000,
  box2: 7400,
  box3: 84000,
  box4: 5208,
  box5: 84000,
  box6: 1218,
  box14: [{ label: "CA SDI", amount: 1008 }],
  box15: "CA",
  box16: 84000,
  box17: 3100,
};

const surveyW2: W2FactValue = {
  owner: "spouse",
  employerName: "Northvale Land Survey Co",
  employerEin: "12-3456872",
  employerAddress: { line1: "1510 Esplanade", city: "Chico", state: "CA", zip: "95926" },
  employee: { ...SPOUSE, address: HOME },
  box1: 61500,
  box2: 4300,
  box3: 61500,
  box4: 3813,
  box5: 61500,
  box6: 892,
  box14: [{ label: "CA SDI", amount: 738 }],
  box15: "CA",
  box16: 61500,
  box17: 1650,
};

/* The request: the disaster, the home it burned, both postponements, and every kind of proof. */
export const SAERIN_DISASTER_RELIEF: CaDisasterReliefFactValue = {
  disasterName: "Ridgeview Complex Fire 2026",
  femaNumber: "FEMA-4921-DR",
  dateBegan: "2026-01-14",
  location: {
    street: "1290 Ridgeview Ln",
    city: "Paradise",
    county: "Butte",
    state: "CA",
    zip: "95969",
  },
  federalPostponementEnds: "2026-10-15",
  statePostponementEnds: "2026-06-15",
  documentation: [
    "fema_approval_letter",
    "insurance_claim",
    "relief_assistance_verification",
    "records_in_disaster_area",
    "sba_loan_award_letter",
    "law_enforcement_report",
    "other",
  ],
  explanation:
    "Our home and our tax records burned. We lived in a shelter and then a motel until August 2026.",
};

export const saerinFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/09/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.apt", "Unit 3"),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Butte"),
  idFact("occupation", "Teacher"),
  idFact("phone", "530-555-0187"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.occupation, "Land surveyor", "Verbal: spouse's occupation."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Verbal: spouse's SSN."),
  fact("identity", SPOUSE_KEYS.dob, "11/30/1982", "Verbal: spouse's date of birth."),
  fact("wages", makeW2FactKey("feather-ridge"), schoolW2, "W-2 from Feather Ridge USD."),
  fact("wages", makeW2FactKey("northvale"), surveyW2, "W-2 from Northvale Land Survey."),
  fact(
    CA_DISASTER_RELIEF_CATEGORY,
    CA_DISASTER_RELIEF_KEY,
    SAERIN_DISASTER_RELIEF,
    "Verbal, 2026-11-28: the fire, the burned home, the postponement dates on the FTB and IRS disaster pages, the proof they hold.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
];
