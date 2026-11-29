/*
 * Part IV, Significant Contacts With Foreign Country or Countries in 2025:
 * each line prints a stated answer (irs-8840-form-2025::sec::face-part-iv::b01,
 * b02). "Your answers to the questions in Part IV will help establish the
 * jurisdiction to which you have a closer connection"
 * (establishing-a-closer-connection::b01); the engine judges none of them.
 */

import { unsupported } from "../../types.js";
import { answer, when, yesNo, type Answer, type Claim } from "./answers.js";
import { LINE_20_BOXES, line20Boxes } from "./lines.js";

const LINE_20_OVERFLOW = `Line 20 has ${LINE_20_BOXES} boxes for banks (face-part-iv::b01); the engine writes no attached statement for a fifth bank.`;

/* Line 20, box a to d (index 0 to 3): one bank on each box, in the order stated. */
const line20Box = (index: number): Answer<string> =>
  answer((value) => {
    if (value.bankLocations === undefined) return undefined;
    const layout = line20Boxes(value.bankLocations);
    return layout.fits ? layout.boxes[index] : unsupported(LINE_20_OVERFLOW);
  });

const line21 = yesNo((value) => value.businessElsewhere);
const line25a = yesNo((value) => value.completedFormW8);
const line25b = yesNo((value) => value.completedFormW9);
const line25c = yesNo((value) => value.completedOtherUsForms);
const line28 = yesNo((value) => value.usSourceIncome);
const line30 = yesNo((value) => value.foreignHealthPlan);

const text = (read: (value: Claim) => string | undefined): Answer<string> => answer(read);

/* Lines 14 to 20: the home, the family, the belongings and the banks. */
function homeAndBelongings(): Record<string, Answer<unknown>> {
  return {
    // "A 'permanent home' is a dwelling unit ... available at all times" (part-iv::b01).
    "1.line.14_permanent_home_location": text((value) => value.permanentHome),
    // Line 15 only "If you had more than one permanent home": blank when none is stated.
    "1.line.15_other_permanent_homes": text((value) => value.otherPermanentHomes),
    "1.line.16_family_location": text((value) => value.familyLocation),
    "1.line.17_automobile_location": text((value) => value.automobileLocation),
    "1.line.18_automobile_registration": text((value) => value.automobileRegistration),
    "1.line.19_personal_belongings_location": text((value) => value.belongingsLocation),
    // The boxes sit in two columns: a and b on the left, c and d on the right.
    "1.line.20a_bank_location": line20Box(0),
    "1.line.20b_bank_location": line20Box(1),
    "1.line.20c_bank_location": line20Box(2),
    "1.line.20d_bank_location": line20Box(3),
  };
}

/* Lines 21 to 25: business, licenses, voting and the forms the person signed. */
function activitiesAndForms(): Record<string, Answer<unknown>> {
  return {
    "1.line.21_business_elsewhere_yes": line21.yes,
    "1.line.21_business_elsewhere_no": line21.no,
    // 'If "Yes," where?'
    "1.line.21_business_location": when(
      (value) => value.businessElsewhere === true,
      (value) => value.businessLocation,
    ),
    "1.line.22a_drivers_license_issued": text((value) => value.driversLicense),
    // Line 22b only "If you hold a second driver's license": blank when none is stated.
    "1.line.22b_second_license_issued": text((value) => value.secondDriversLicense),
    "1.line.23_voter_registration": text((value) => value.voterRegistration),
    "1.line.24_country_of_residence_listed": text((value) => value.residenceListedOnDocuments),
    "1.line.25a_form_w8_completed_yes": line25a.yes,
    "1.line.25a_form_w8_completed_no": line25a.no,
    "1.line.25b_form_w9_completed_yes": line25b.yes,
    "1.line.25b_form_w9_completed_no": line25b.no,
    "1.line.25c_other_us_forms_yes": line25c.yes,
    "1.line.25c_other_us_forms_no": line25c.no,
    // 'If "Yes," indicate the form(s)'
    "1.line.25c_other_us_forms_listed": when(
      (value) => value.completedOtherUsForms === true,
      (value) => value.otherUsFormsListed,
    ),
  };
}

/* Lines 26 to 30: documents, income, investments and the health plan. */
function moneyAndHealth(): Record<string, Answer<unknown>> {
  return {
    "1.line.26_documents_kept_countries": text((value) => value.documentsCountries),
    "1.line.27_income_source_countries": text((value) => value.incomeSourceCountries),
    "1.line.28_us_source_income_yes": line28.yes,
    "1.line.28_us_source_income_no": line28.no,
    // 'If "Yes," what type?'
    "1.line.28_us_income_type": when(
      (value) => value.usSourceIncome === true,
      (value) => value.usSourceIncomeType,
    ),
    // "For stocks and bonds, indicate the country of origin of the stock company or debtor" (line-29::b01).
    "1.line.29_investment_countries": text((value) => value.investmentCountries),
    "1.line.30_foreign_health_plan_yes": line30.yes,
    "1.line.30_foreign_health_plan_no": line30.no,
    // 'If "Yes," in what country?'
    "1.line.30_health_plan_country": when(
      (value) => value.foreignHealthPlan === true,
      (value) => value.healthPlanCountry,
    ),
    // 'If "No," please explain'
    "1.line.30_no_health_plan_explanation": when(
      (value) => value.foreignHealthPlan === false,
      (value) => value.noHealthPlanExplanation,
    ),
  };
}

export function partIVBindings(): Record<string, Answer<unknown>> {
  return { ...homeAndBelongings(), ...activitiesAndForms(), ...moneyAndHealth() };
}
