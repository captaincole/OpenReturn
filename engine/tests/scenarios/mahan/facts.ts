/*
 * Publicly disclosed 2025 federal tax return (California Secretary of State
 * 2026 gubernatorial filing — Matthew Mahan & Silviawedad Scandar). Sensitive
 * PII (SSNs, EINs, street addresses, dependent/caregiver/household-employee
 * names) is replaced with placeholders. Document facts match the synthetic
 * PDFs in docs/ (generate-docs.ts).
 */

import {
  DEPENDENT_CARE_KEYS,
  ESTIMATED_TAX_KEYS,
  FEDERAL_RETURN_KEYS,
  FILER_ITIN_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  HOUSEHOLD_EMPLOYMENT_KEYS,
  MORTGAGE_KEYS,
  NET_INVESTMENT_INCOME_KEYS,
  QBI_LOSS_CARRYFORWARD_KEY,
  SPOUSE_KEYS,
  makeBusinessFactKey,
  makeDependentCareProviderFactKey,
  makeDependentCareQualifyingPersonFactKey,
  makeDependentFactKey,
  makeDividendFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeHouseholdEmployeeFactKey,
  makeHouseholdFutaEmployeeFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeStateUnemploymentFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DependentCareProviderFactValue,
  type DependentFactValue,
  type DividendFactValue,
  type InterestFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type W2FactValue,
} from "../../../src/facts/index.js";
import type { TaxFactRow } from "../../../src/facts/rows.js";
import { identityFact } from "../../helpers/fixtureBuilders.js";

export const MAHAN_USER_ID = "mahan-verified";
export const MAHAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-09T00:00:00Z";
const FILED = "Public 2025 federal return disclosure (README.md)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MAHAN_USER_ID,
  taxYear: MAHAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* The couple as the synthetic documents print them (generate-docs.ts reads this too). */
export const MAHAN_TAXPAYER = {
  firstName: "Matthew",
  lastName: "Mahan",
  ssn: "400-00-0201",
  dob: "01/01/1982",
  occupation: "Elected Official",
  address: { line1: "200 Civic Center Way", city: "San Jose", state: "CA", zip: "95113" },
};

export const MAHAN_SPOUSE = {
  firstName: "Silviawedad",
  lastName: "Scandar",
  ssn: "400-00-0202",
  dob: "01/01/1983",
  occupation: "President",
};

export const MAHAN_W2_CITY: W2FactValue = {
  owner: "taxpayer",
  employerName: "City of San Jose",
  employerEin: "99-0000201",
  employerAddress: { line1: "200 E Santa Clara St", city: "San Jose", state: "CA", zip: "95113" },
  employee: {
    firstName: MAHAN_TAXPAYER.firstName,
    lastName: MAHAN_TAXPAYER.lastName,
    ssn: MAHAN_TAXPAYER.ssn,
    address: MAHAN_TAXPAYER.address,
  },
  box1: 225912,
  box2: 40670,
  box3: 0,
  box4: 0,
  box5: 255862,
  box6: 3710,
  box13: { retirementPlan: true },
  box15: "CA",
  box16: 225912,
  box17: 18599,
};

export const MAHAN_W2_SCHOOL: W2FactValue = {
  owner: "spouse",
  employerName: "Cristo Rey San Jose High School",
  employerEin: "99-0000202",
  employerAddress: { line1: "1390 Five Wounds Ln", city: "San Jose", state: "CA", zip: "95116" },
  employee: {
    firstName: MAHAN_SPOUSE.firstName,
    lastName: MAHAN_SPOUSE.lastName,
    ssn: MAHAN_SPOUSE.ssn,
    address: MAHAN_TAXPAYER.address,
  },
  box1: 267438,
  box2: 45775,
  box3: 176100,
  box4: 10918,
  box5: 269393,
  box6: 5034,
  box13: { retirementPlan: true },
  box14: [{ label: "CA SDI", amount: 3490 }],
  box15: "CA",
  box16: 267438,
  box17: 19185,
};

export const MAHAN_INT_GS: InterestFactValue = {
  payerName: "Goldman Sachs Bank USA",
  payerTin: "99-0000203",
  box1: 8767,
};

export const MAHAN_INT_USBANK: InterestFactValue = {
  payerName: "US Bank NA",
  payerTin: "99-0000204",
  box1: 328,
};

export const MAHAN_INT_SCHWAB: InterestFactValue = {
  payerName: "Charles Schwab",
  payerTin: "99-0000205",
  box1: 2,
};

export const MAHAN_DIV_SCHWAB: DividendFactValue = {
  payerName: "Charles Schwab",
  payerTin: "99-0000205",
  box1a: 1160,
  box1b: 739,
  box5: 108,
  box7: 42,
};

export const MAHAN_K1_NMCS: PartnershipK1FactValue = {
  form: "1065",
  entityName: "NMCS LLC",
  entityEin: "99-0000241",
  finalK1: true,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: 0,
  lossPercent: 0,
  capitalPercent: 0,
  boxes: [{ box: "1", amount: -198 }],
  section199A: {
    qualifiedBusinessIncome: -198,
    w2Wages: 0,
    qualifiedPropertyUbia: 0,
    specifiedService: false,
  },
};

const nmcsHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 6563,
  carriedLosses: { passive: 142 },
  carriedPassiveQualifiedBusinessLoss: 0,
  disposedOfEntirely: true,
  gainOnDisposition: 0,
};

export const MAHAN_MORTGAGE = {
  lenderName: "Silicon Valley Home Loans",
  lenderTin: "99-0000206",
  lenderStreet: "100 First St",
  lenderCityStateZip: "San Jose, CA 95113",
  box1: 24400,
  box2: 500000,
  box3: "01/01/2020",
};

export const MAHAN_CARE_PROVIDER_1: DependentCareProviderFactValue = {
  name: "San Jose Preschool",
  address: { line1: "10 Elm Ave", city: "San Jose", state: "CA", zip: "95113" },
  tin: "99-0000221",
  householdEmployee: false,
  amountPaid: 5150,
};

export const MAHAN_CARE_PROVIDER_2: DependentCareProviderFactValue = {
  name: "Valley Youth Art Program",
  address: { line1: "20 Oak Ave", city: "San Jose", state: "CA", zip: "95113" },
  tin: "99-0000222",
  householdEmployee: false,
  amountPaid: 980,
};

/*
 * Two regional transit board 1099-NEC meeting stipends ($1,700 + $2,700 = $4,400)
 * reported on Schedule C (code 541600) and Schedule SE; excluded from QBI on
 * Form 8995-A (ex-officio public-official board stipends, IRC § 199A(d)(1)(B)).
 */
const boardStipendBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Regional Board Service",
  code: "541600",
  name: "Matthew Mahan",
  accountingMethod: "cash",
  materiallyParticipated: true,
  sellsGoods: false,
  paymentsRequire1099: false,
  grossReceipts: 4400,
  qualifiedBusiness: false,
};

const child1: DependentFactValue = {
  firstName: "Child1",
  lastName: "Mahan",
  ssn: "400-00-0211",
  dob: "01/01/2018",
  relationship: "Daughter",
  monthsLivedWithYou: 12,
  livedInUs: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
  usCitizenOrResident: true,
};

const child2: DependentFactValue = {
  firstName: "Child2",
  lastName: "Mahan",
  ssn: "400-00-0212",
  dob: "01/01/2020",
  relationship: "Son",
  monthsLivedWithYou: 12,
  livedInUs: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
  usCitizenOrResident: true,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MAHAN_USER_ID, taxYear: MAHAN_TAX_YEAR, suffix, value });

export const mahanFacts: TaxFactRow[] = [
  idFact("name.first", MAHAN_TAXPAYER.firstName),
  idFact("name.last", MAHAN_TAXPAYER.lastName),
  idFact("ssn", MAHAN_TAXPAYER.ssn),
  idFact("dob", MAHAN_TAXPAYER.dob),
  idFact("occupation", MAHAN_TAXPAYER.occupation),
  idFact("address.street", MAHAN_TAXPAYER.address.line1),
  idFact("address.city", MAHAN_TAXPAYER.address.city),
  idFact("address.state", MAHAN_TAXPAYER.address.state),
  idFact("address.zip", MAHAN_TAXPAYER.address.zip),
  fact("identity", FILER_ITIN_KEYS.taxpayer, false, "Placeholder SSN in 400 range (not an ITIN)."),
  fact("identity", SPOUSE_KEYS.firstName, MAHAN_SPOUSE.firstName, FILED),
  fact("identity", SPOUSE_KEYS.lastName, MAHAN_SPOUSE.lastName, FILED),
  fact("identity", SPOUSE_KEYS.ssn, MAHAN_SPOUSE.ssn, "Placeholder SSN."),
  fact("identity", SPOUSE_KEYS.dob, MAHAN_SPOUSE.dob, FILED),
  fact("identity", SPOUSE_KEYS.occupation, MAHAN_SPOUSE.occupation, FILED),
  fact("identity", FILER_ITIN_KEYS.spouse, false, "Placeholder SSN in 400 range (not an ITIN)."),

  fact(
    "dependents",
    makeDependentFactKey("child_1"),
    child1,
    `${FILED}: qualifying child under 13 (placeholder name and SSN).`,
  ),
  fact(
    "dependents",
    makeDependentFactKey("child_2"),
    child2,
    `${FILED}: qualifying child under 13 (placeholder name and SSN).`,
  ),

  // Form 2441 Dependent Care ($5,150 + $980 = $6,130; $3,065 per child -> capped at $6,000 * 20% = $1,200)
  fact(
    "dependents",
    DEPENDENT_CARE_KEYS.priorYearExpensesPaid,
    0,
    `${FILED}: Form 2441 line 9b blank.`,
  ),
  fact(
    "dependents",
    DEPENDENT_CARE_KEYS.studentOrDisabledSpouse,
    false,
    `${FILED}: both spouses had full-year W-2 earned income.`,
  ),
  fact(
    "dependents",
    makeDependentCareProviderFactKey("san_jose_preschool"),
    MAHAN_CARE_PROVIDER_1,
    "Care provider year-end statement (docs/09-san-jose-preschool-care.pdf).",
  ),
  fact(
    "dependents",
    makeDependentCareProviderFactKey("valley_youth_art"),
    MAHAN_CARE_PROVIDER_2,
    "Care provider year-end statement (docs/10-valley-youth-art-care.pdf).",
  ),
  fact(
    "dependents",
    makeDependentCareQualifyingPersonFactKey("child_1"),
    { dependentSlug: "child_1", expensesPaid: 3065 },
    `${FILED}: Form 2441 Part II line 2.`,
  ),
  fact(
    "dependents",
    makeDependentCareQualifyingPersonFactKey("child_2"),
    { dependentSlug: "child_2", expensesPaid: 3065 },
    `${FILED}: Form 2441 Part II line 2.`,
  ),

  // W-2s
  fact(
    "wages",
    makeW2FactKey("city_of_san_jose"),
    MAHAN_W2_CITY,
    "W-2 from City of San Jose (docs/01-city-of-san-jose-w2.pdf).",
  ),
  fact(
    "wages",
    makeW2FactKey("cristo_rey"),
    MAHAN_W2_SCHOOL,
    "W-2 from Cristo Rey San Jose High School (docs/02-cristo-rey-high-school-w2.pdf).",
  ),

  // Interest & Dividends
  fact(
    "investment_income",
    makeInterestFactKey("goldman_sachs"),
    MAHAN_INT_GS,
    "Form 1099-INT from Goldman Sachs Bank USA (docs/03-goldman-sachs-1099-int.pdf).",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("us_bank"),
    MAHAN_INT_USBANK,
    "Form 1099-INT from US Bank NA (docs/04-us-bank-1099-int.pdf).",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("schwab_int"),
    MAHAN_INT_SCHWAB,
    "Form 1099-INT from Charles Schwab (docs/05-charles-schwab-1099-int.pdf).",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("schwab_div"),
    MAHAN_DIV_SCHWAB,
    "Form 1099-DIV from Charles Schwab (docs/06-charles-schwab-1099-div.pdf).",
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    `${FILED}: $42 foreign tax paid on Form 1099-DIV is fully creditable.`,
  ),

  // Schedule C (non-QBI regional transit board stipends)
  fact(
    "self_employment",
    makeBusinessFactKey("board_stipends"),
    boardStipendBusiness,
    `${FILED}: Schedule C Statement 12 ($1,700 + $2,700 = $4,400).`,
  ),

  // Partnership K-1 (NMCS LLC: final K-1, complete passive disposition, -$198 current + -$142 prior PAL = -$340)
  fact(
    "k1",
    makePartnershipK1FactKey("nmcs"),
    MAHAN_K1_NMCS,
    "Schedule K-1 (Form 1065) from NMCS LLC (docs/07-nmcs-llc-k1-1065.pdf).",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey("nmcs"),
    nmcsHolding,
    `${FILED}: Schedule E Part II entire disposition of passive activity ($142 prior PAL; basis $6,563).`,
  ),
  fact(
    "qbi",
    QBI_LOSS_CARRYFORWARD_KEY,
    840,
    `${FILED}: Schedule C (Form 8995-A) Statement 21 prior-year QBI loss carryforward.`,
  ),

  // Schedule H (California household employer, credit reduction state)
  fact(
    "household_employment",
    makeHouseholdEmployeeFactKey("household_emp"),
    {
      employeeName: "Household Employee",
      employerEin: "99-0000290",
      box1: 6008,
      box2: 0,
      box3: 6008,
      box5: 6008,
    },
    `${FILED}: Schedule H Part I lines 1 and 3 ($6,008 SS/Medicare wages).`,
  ),
  fact(
    "household_employment",
    makeHouseholdFutaEmployeeFactKey("household_emp"),
    {
      employeeName: "Household Employee",
      cashWages: 6008,
      familyMemberExempt: false,
    },
    `${FILED}: Schedule H Part II line 20 ($6,008 FUTA wages).`,
  ),
  fact(
    "household_employment",
    HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter,
    true,
    `${FILED}: Schedule H line C.`,
  ),
  fact(
    "household_employment",
    HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime,
    true,
    `${FILED}: Schedule H line 11 Yes.`,
  ),
  fact(
    "household_employment",
    HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable,
    true,
    `${FILED}: Schedule H line 12 Yes.`,
  ),
  fact(
    "household_employment",
    makeStateUnemploymentFactKey("ca"),
    {
      state: "CA",
      taxableWages: 6541,
      experienceRate: { rate: 0.018, from: "2025-01-01", to: "2025-12-31" },
      contributionsPaid: 0,
      futaWagesInState: 6008,
    },
    `${FILED}: Schedule H Section B line 17 (CA, $6,541 taxable wages, 0.018 experience rate, 1.2% credit reduction).`,
  ),

  // Schedule A (2025 SALT phasedown: $41,274 state tax + $38,617 RE tax = $79,891 capped at $37,793)
  fact("medical", "medical.expenses_total", 0, `${FILED}: Schedule A line 1 blank.`),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    `${FILED}: Schedule A Statement 9.`,
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    `${FILED}: Schedule A Statement 9.`,
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 38617, `${FILED}: Schedule A line 5b.`),
  fact(
    "state_local_tax",
    "state_local_tax.personal_property",
    0,
    `${FILED}: Schedule A line 5c blank.`,
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    MAHAN_MORTGAGE.box1,
    "Form 1098 from Silicon Valley Home Loans, box 1 (docs/08-home-mortgage-1098.pdf).",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    MAHAN_MORTGAGE.box2,
    "Form 1098 from Silicon Valley Home Loans, box 2 (docs/08-home-mortgage-1098.pdf).",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    MAHAN_MORTGAGE.box3,
    "Form 1098 from Silicon Valley Home Loans, box 3 (docs/08-home-mortgage-1098.pdf).",
  ),
  fact("charitable", "charitable.cash", 3099, `${FILED}: Schedule A line 11.`),
  fact(
    "charitable",
    "charitable.all_to_fifty_percent_organizations",
    true,
    `${FILED}: Schedule A line 11 public charity gifts.`,
  ),
  fact("charitable", "charitable.noncash", 0, `${FILED}: Schedule A line 12 blank.`),
  fact("charitable", "charitable.carryover", 0, `${FILED}: Schedule A line 13 blank.`),

  // Form 8960 Line 7 ($174 deduction recovery) & Line 9b ($739 state income tax allocable to NII)
  fact(
    "investment_income",
    NET_INVESTMENT_INCOME_KEYS.otherModifications,
    174,
    `${FILED}: Form 8960 line 7 Deduction Recoveries Worksheet (Statement 23).`,
  ),
  fact(
    "state_local_tax",
    "state_local_tax.allocable_to_investment_income",
    739,
    `${FILED}: Form 8960 line 9b state tax pro-ration worksheet.`,
  ),

  // Estimated payments ($14,298 prior overpay + $1,702 Q4 = $16,000); entire $4,754 overpayment applied to 2026
  fact(
    "estimated_payments",
    ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied,
    14298,
    `${FILED}: 2024 overpayment applied to 2025 estimated tax.`,
  ),
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("q4"),
    { date: "2026-01-15", amount: 1702 },
    `${FILED}: 2025 Q4 estimated tax payment ($16,000 total on Form 1040 line 26).`,
  ),
  fact(
    "refund",
    FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax,
    4754,
    `${FILED}: Form 1040 line 36 applies entire overpayment to 2026 estimated tax.`,
  ),
];
