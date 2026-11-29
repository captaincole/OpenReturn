/*
 * A made-up alien who claims the closer connection exception (README.md):
 * every name, number and place is invented. No document holds these answers:
 * each is stated by Ila.
 */

import {
  makeCloserConnectionFactKey,
  type CloserConnectionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ILA_USER_ID = "ila-integration";
export const ILA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ILA_USER_ID,
  taxYear: ILA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ILA = {
  firstName: "Ila",
  middleInitial: "R",
  lastName: "Brannagh",
  // An ITIN, which starts with 9: invented.
  taxpayerId: "900-78-8840",
};

/*
 * Ila's claim: a tax home in Canada from January 1 to May 31, 2025, then in
 * Mexico for the rest of the year (Part III). 150 days in the United States in
 * 2025, 120 in 2024, 90 in 2023: 150 + 40 + 15 = 205 weighted days, so she
 * meets the substantial presence test, and 150 is fewer than 183.
 */
const ilaClaim: CloserConnectionFactValue = {
  addressInCountryOfResidence:
    "Calle Hidalgo 412, Colonia Centro\nSan Miguel de Allende, Guanajuato 37700\nMexico",
  addressInUnitedStates: "2207 Gulf Heron Lane, Unit 4\nSarasota, FL 34231",
  visaOrStatus: "B-2",
  entryDate: "2025-10-27",
  citizenshipCountries: "Canada",
  passportCountries: "Canada",
  passportNumbers: "AX401882",
  daysPresent2025: 150,
  daysPresent2024: 120,
  daysPresent2023: 90,
  appliedForGreenCard: false,
  taxHomeInUnitedStates: false,
  taxHomeChanged: true,
  taxHomeJanuary1: "Kingston, Ontario, Canada",
  taxHomeAfterChange: "San Miguel de Allende, Guanajuato, Mexico, from June 1, 2025",
  closerConnectionToEach: true,
  subjectToResidentTax: true,
  filedForeignReturns: false,
  foreignTaxExplanation:
    "Canada: 2025 return will be filed by April 30, 2026. Mexico: return not yet due; it will be filed by April 30, 2026.",
  permanentHome: "Kingston, Canada to May 31; then Mexico",
  otherPermanentHomes: "Sarasota, Florida condominium, owned; used only for winter stays",
  familyLocation: "Kingston, Ontario, Canada",
  automobileLocation: "San Miguel de Allende, Mexico; a second car in Sarasota, Florida",
  automobileRegistration: "Ontario, Canada; Florida",
  belongingsLocation: "San Miguel de Allende, Mexico",
  bankLocations: [
    "Kingston, Ontario, Canada",
    "Toronto, Ontario, Canada",
    "San Miguel de Allende, Mexico",
    "Sarasota, Florida",
  ],
  businessElsewhere: true,
  businessLocation: "Ottawa, Ontario, Canada (board meetings)",
  driversLicense: "Ontario, Canada",
  secondDriversLicense: "Guanajuato, Mexico",
  voterRegistration: "Kingston and the Islands, Ontario, Canada",
  residenceListedOnDocuments: "Mexico",
  completedFormW8: true,
  completedFormW9: false,
  completedOtherUsForms: true,
  otherUsFormsListed: "Form 8840 for 2024",
  documentsCountries: "Canada and Mexico",
  incomeSourceCountries: "Canada",
  usSourceIncome: true,
  usSourceIncomeType: "Dividends from U.S. stocks",
  investmentCountries: "Canada and the United States",
  foreignHealthPlan: true,
  healthPlanCountry: "Canada (Ontario Health Insurance Plan)",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ILA_USER_ID, taxYear: ILA_TAX_YEAR, suffix, value });

export const ilaFacts: TaxFactRow[] = [
  idFact("name.first", ILA.firstName),
  idFact("name.middle_initial", ILA.middleInitial),
  idFact("name.last", ILA.lastName),
  idFact("ssn", ILA.taxpayerId),
  idFact("dob", "07/14/1971"),
  idFact("address.street", "2207 Gulf Heron Lane, Unit 4"),
  idFact("address.city", "Sarasota"),
  idFact("address.state", "FL"),
  idFact("address.zip", "34231"),
  idFact("occupation", "Mining engineer"),
  idFact("phone", "941-555-0184"),
  fact(
    "foreign",
    makeCloserConnectionFactKey("taxpayer"),
    ilaClaim,
    "Stated by Ila: her visa, passport, days, tax homes and ties for Form 8840.",
  ),
];
