/*
 * A made-up head of household in Amarillo, Texas (README.md): every name,
 * number and amount is invented. A paid preparer prepares the return, which
 * claims the EIC, the child tax credits, the AOTC and head of household
 * filing status, so she completes Form 8867. No input documents: the W-2 and
 * the Form 1098-T are the boxes as the documents would print them. The rest
 * are answers Maigan states, and the preparer's own answers.
 */

import {
  EIC_KEYS,
  FORM_8862_KEYS,
  FORM_8867_KEYS,
  makeDependentFactKey,
  makeEducationCreditStudentFactKey,
  makeForm1098TFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type EducationCreditStudentFactValue,
  type Form1098TFactValue,
  type Form8867AnswersFactValue,
  type Form8867PreparerFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MAIGAN_USER_ID = "maigan-synthetic";
export const MAIGAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

export const MAIGAN = {
  firstName: "Maigan",
  lastName: "Harrowmere",
  ssn: "400-00-8867",
  street: "1912 Sagebrush Court",
  city: "Amarillo",
  state: "TX",
  zip: "79106",
};

const HOME = { line1: MAIGAN.street, city: MAIGAN.city, state: MAIGAN.state, zip: MAIGAN.zip };
const STATED = "Stated by Maigan.";
const PREPARER_NOTE = "Paid preparer's own answer (Joren Aldwick, Canyon Lane Tax Service).";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MAIGAN_USER_ID,
  taxYear: MAIGAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MAIGAN_USER_ID, taxYear: MAIGAN_TAX_YEAR, suffix, value });

// Her W-2 from a home health agency (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "High Plains Home Health LLC",
  employerEin: "00-0008867",
  employerAddress: { line1: "4410 Bell Street", city: "Amarillo", state: "TX", zip: "79109" },
  employee: {
    firstName: MAIGAN.firstName,
    lastName: MAIGAN.lastName,
    ssn: MAIGAN.ssn,
    address: HOME,
  },
  box1: 34000,
  box2: 900,
  box3: 34000,
  box4: 2108,
  box5: 34000,
  box6: 493,
  box13: { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false },
};

// Tavi, 9, in the home all year: the child tax credit and the EIC.
const tavi: DependentFactValue = {
  firstName: "Tavi",
  lastName: "Harrowmere",
  ssn: "400-00-8868",
  relationship: "Son",
  dob: "05/21/2016",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};

// Rhea, 19, a full-time college student who lives at home: the EIC, the ODC and the AOTC.
const rhea: DependentFactValue = {
  firstName: "Rhea",
  lastName: "Harrowmere",
  ssn: "400-00-8869",
  relationship: "Daughter",
  dob: "02/11/2006",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: true,
  permanentlyDisabled: false,
};

export const COLLEGE_1098T_KEY = makeForm1098TFactKey("panhandle-college", "rhea");

// Rhea's college: spring and fall 2025 tuition.
const college1098T: Form1098TFactValue = {
  filerName: "Panhandle Community College",
  filerAddress: {
    line1: "2200 South Washington Street",
    city: "Amarillo",
    state: "TX",
    zip: "79109",
  },
  filerEin: "00-0008870",
  studentName: "Rhea Harrowmere",
  studentTin: "XXX-XX-8869",
  box1: 3800,
  box8: true,
};

// Rhea: first-year degree student, no AOTC before, no felony conviction.
const rheaStudent: EducationCreditStudentFactValue = {
  studentName: "Rhea Harrowmere",
  studentSsn: rhea.ssn!,
  institutions: [{ form1098TKey: COLLEGE_1098T_KEY, received2024Form1098TBox7: false }],
  aocClaimedFourPriorYears: false,
  enrolledHalfTimeInProgram: true,
  completedFirstFourYears: false,
  felonyDrugConviction: false,
  academicPeriods: [
    { description: "Spring 2025", tuitionAndFeesPaid: 1800, taxFreeAssistance: 0 },
    {
      description: "Fall 2025",
      tuitionAndFeesPaid: 2000,
      courseMaterialsPaid: 300,
      taxFreeAssistance: 0,
    },
  ],
};

// The header: the preparer who determined every benefit and signs the return.
const preparer: Form8867PreparerFactValue = { name: "Joren Aldwick", ptin: "P00088671" };

/*
 * Lines 1 to 15. Maigan said she paid $4,100 for Rhea's courses, but the
 * Form 1098-T shows $3,800, so line 4 is Yes: the preparer asked, saw the
 * bookstore receipt for $300 of course books, and wrote it down. No
 * Schedule C, so line 8 is N/A (the return settles it; no answer is asked).
 * Her husband died in 2019, so no child has parents who live apart: line 12
 * N/A.
 */
const answers: Form8867AnswersFactValue = {
  usedTaxYearInformation: true,
  completedCreditWorksheets: true,
  satisfiedKnowledge: true,
  informationAppearedIncorrect: true,
  madeReasonableInquiries: true,
  documentedInquiries: true,
  satisfiedRecordRetention: true,
  documentsReliedOn: [
    "Form 1098-T for Rhea Harrowmere",
    "School records for Tavi Harrowmere",
    "Bookstore receipt for Rhea's course books",
  ],
  askedForSubstantiation: true,
  askedAboutEarlierDisallowance: true,
  eicEligibilityDetermined: true,
  askedChildResidency: true,
  explainedEicTiebreakerRules: true,
  qualifyingPersonsAreUsDependents: true,
  explainedCtcResidencyRule: true,
  explainedDivorcedParentsRules: "not_applicable",
  aotcSubstantiationProvided: true,
  hohEligibilityDetermined: true,
  certifiesAnswers: true,
};

export const maiganFacts: TaxFactRow[] = [
  idFact("name.first", MAIGAN.firstName),
  idFact("name.last", MAIGAN.lastName),
  idFact("ssn", MAIGAN.ssn),
  idFact("dob", "08/17/1984"),
  idFact("address.street", MAIGAN.street),
  idFact("address.city", MAIGAN.city),
  idFact("address.state", MAIGAN.state),
  idFact("address.zip", MAIGAN.zip),
  idFact("occupation", "Home health aide"),
  idFact("phone", "806-555-0188"),
  fact("wages", makeW2FactKey("high-plains-home-health"), w2, "W-2 from High Plains Home Health."),
  fact("dependents", makeDependentFactKey("tavi"), tavi, STATED),
  fact("dependents", makeDependentFactKey("rhea"), rhea, STATED),
  fact("education", COLLEGE_1098T_KEY, college1098T, "1098-T from Panhandle Community College."),
  fact(
    "education",
    makeEducationCreditStudentFactKey("rhea"),
    rheaStudent,
    "Stated by Maigan: Rhea's degree program, paid amounts by term.",
  ),
  /* The EIC questions. */
  fact("other", EIC_KEYS.nonresidentAlien, false, STATED),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false, STATED),
  fact(
    "other",
    EIC_KEYS.deniedInEarlierYear,
    true,
    "Stated by Maigan: the IRS disallowed the 2022 EIC after an audit of a child's residency.",
  ),
  fact("other", EIC_KEYS.barredByIrs, false, "Stated by Maigan: no ban notice."),
  /* Form 8862 line 3: the 2022 denial was about residency, not income. */
  fact("other", FORM_8862_KEYS.eicOnlyIncomeMisreported, false, STATED),
  /* Form 8867: the preparer's own statements. */
  fact("other", FORM_8867_KEYS.preparer, preparer, PREPARER_NOTE),
  fact("other", FORM_8867_KEYS.answers, answers, PREPARER_NOTE),
];
