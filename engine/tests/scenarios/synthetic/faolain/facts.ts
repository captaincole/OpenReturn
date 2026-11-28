/*
 * Made-up taxpayer (README.md): a head of household in Oakland, California,
 * all year, with one daughter, a W-2 and a small hair braiding business. A
 * paid preparer prepares the return and completes FTB 3596 for the California
 * EITC. Every name, number and address is invented. No fact has a document:
 * the W-2 facts are its boxes, and the preparer's facts are her own answers.
 */

import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  CA_EITC_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  EIC_KEYS,
  HEAD_OF_HOUSEHOLD_KEYS,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaEitcDueDiligenceFactValue,
  type CaEitcPreparerFactValue,
  type DependentFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FAOLAIN_USER_ID = "faolain-synthetic";
export const FAOLAIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "418 Corrigan Way", city: "Oakland", state: "CA", zip: "94607" };
const TAXPAYER = { firstName: "Faolain", lastName: "Dorvane", ssn: "400-00-0596" };
const PREPARER_NOTE = "Paid preparer's own answer (Maren Ostrow, Lakeshore Tax Help).";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FAOLAIN_USER_ID,
  taxYear: FAOLAIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FAOLAIN_USER_ID, taxYear: FAOLAIN_TAX_YEAR, suffix, value });

/* Her W-2 from a salon: California wages, with a little withholding. */
const salonW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Harborlight Salon LLC",
  employerEin: "12-3459601",
  employerAddress: { line1: "77 Clay Street", city: "Oakland", state: "CA", zip: "94612" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 11000,
  box2: 300,
  box3: 11000,
  box4: 682,
  box5: 11000,
  box6: 159.5,
  box13: { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false },
  box15: "CA",
  box16: 11000,
  box17: 40,
};

/* Her braiding business on Schedule C: a $5,000 profit, so Schedule SE files. */
const braiding: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Hair braiding",
  code: "812111", // Barber shops (hair care services)
  name: "Dorvane Braids",
  address: { street: HOME.line1, city: HOME.city, state: HOME.state, zip: HOME.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 7400,
  expenses: { supplies: 1900, advertising: 500 },
  allInvestmentAtRisk: true,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const daughter: DependentFactValue = {
  firstName: "Liane",
  lastName: "Dorvane",
  ssn: "400-00-0597",
  relationship: "Daughter",
  dob: "06/14/2017",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
  grossIncome: 0,
};

/* Line 1: the preparer who determined the EITC, a supervised preparer in a CPA firm. */
const preparer: CaEitcPreparerFactValue = {
  name: "Maren Ostrow",
  ptin: "P00059612",
  licenseType: "other",
  licenseTypeOther: "Supervised preparer",
  licenseState: "CA",
  licenseNumber: "SP-20441",
};

/* Lines 2 to 10: the preparer's answers. A school letter settled a doubt about the daughter's address. */
const answers: CaEitcDueDiligenceFactValue = {
  completedForm3514: true,
  completedWorksheet: true,
  satisfiedKnowledge: true,
  informationAppearedIncorrect: true,
  madeReasonableInquiries: true,
  documentedInquiries: true,
  satisfiedRecordRetention: true,
  documentsReliedOn: [
    "School records for Liane Dorvane",
    "Landlord statement for 418 Corrigan Way",
    "Records of gross receipts for Dorvane Braids",
    "Bank statements for Dorvane Braids",
  ],
  askedForSubstantiation: true,
  askedSelfEmploymentQuestions: true,
  eligibleForChildrenClaimed: true,
  askedChildResidency: true,
  explainedTiebreakerRules: true,
  certifiesAnswers: true,
};

const IDENTITY: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "09/03/1990"),
  idFact("occupation", "Hair stylist"),
  idFact("phone", "510-555-0196"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Alameda"),
];

const CREDIT_ANSWERS: TaxFactRow[] = [
  fact("other", EIC_KEYS.nonresidentAlien, false, "Verbal: a U.S. citizen."),
  fact("other", EIC_KEYS.mainHomeInUs, true, "Verbal: lived in Oakland all of 2025."),
  fact("other", EIC_KEYS.claimableAsDependent, false, "Verbal: no one can claim her."),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false, "Verbal: not anyone's qualifying child."),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, "Verbal: the IRS never denied her EIC."),
  fact("other", EIC_KEYS.barredByIrs, false, "Verbal: no ban on the EIC."),
  fact("other", CA_EITC_KEYS.ftbDisallowedEarlierYear, false, "Verbal: the FTB never denied it."),
];

export const faolainFacts: TaxFactRow[] = [
  ...IDENTITY,
  fact("wages", makeW2FactKey("harborlight-salon"), salonW2, "W-2 from Harborlight Salon LLC."),
  fact("self_employment", makeBusinessFactKey("dorvane-braids"), braiding, "Her books for 2025."),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    "Verbal: self-employed for California too.",
  ),
  fact("dependents", makeDependentFactKey("liane-dorvane"), daughter, "Verbal: her daughter."),
  fact(
    "filing_status",
    HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus,
    "not_married",
    "Verbal: never married.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: Medi-Cal all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  ...CREDIT_ANSWERS,
  fact("other", CA_EITC_DUE_DILIGENCE_KEYS.preparer, preparer, PREPARER_NOTE),
  fact("other", CA_EITC_DUE_DILIGENCE_KEYS.answers, answers, PREPARER_NOTE),
];
