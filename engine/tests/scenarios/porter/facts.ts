/*
 * Publicly disclosed 2025 federal tax return (California Secretary of State
 * 2026 gubernatorial filing — Katherine Porter). Sensitive PII (SSNs, EINs,
 * street addresses, dependent names) is replaced with placeholders. Document
 * facts match the synthetic PDFs in docs/ (generate-docs.ts).
 */

import {
  ADJUSTMENT_KEYS,
  FILER_ITIN_KEYS,
  MORTGAGE_KEYS,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DependentFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../src/facts/index.js";
import type { TaxFactRow } from "../../../src/facts/rows.js";
import { identityFact } from "../../helpers/fixtureBuilders.js";

export const PORTER_USER_ID = "porter-verified";
export const PORTER_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-09T00:00:00Z";
const FILED = "Public 2025 federal return disclosure (README.md)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: PORTER_USER_ID,
  taxYear: PORTER_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* The taxpayer as the synthetic documents print her (generate-docs.ts reads this too). */
export const PORTER_TAXPAYER = {
  firstName: "Katherine",
  lastName: "Porter",
  ssn: "400-00-0101",
  dob: "01/03/1974",
  occupation: "Professor",
  address: { line1: "100 Campus Dr", city: "Irvine", state: "CA", zip: "92612" },
};

/*
 * Two W-2s reconstructed from Form 1040 line 1a ($297,168), line 25a ($60,634),
 * Schedule SE line 8a ($192,998), Schedule 3 line 11 ($1,047 excess SS),
 * Form 8959 line 1 ($320,719) & line 19 ($5,584), and Schedule A line 5a ($28,094).
 */
export const PORTER_W2_PRIMARY: W2FactValue = {
  owner: "taxpayer",
  employerName: "University Employer",
  employerEin: "99-0000101",
  employerAddress: { line1: "101 Academic Way", city: "Irvine", state: "CA", zip: "92697" },
  employee: {
    firstName: PORTER_TAXPAYER.firstName,
    lastName: PORTER_TAXPAYER.lastName,
    ssn: PORTER_TAXPAYER.ssn,
    address: PORTER_TAXPAYER.address,
  },
  box1: 280000,
  box2: 57000,
  box3: 176100,
  box4: 10918,
  box5: 303551,
  box6: 5335,
  box13: { retirementPlan: true },
  box15: "CA",
  box16: 280000,
  box17: 26500,
};

export const PORTER_W2_SECONDARY: W2FactValue = {
  owner: "taxpayer",
  employerName: "Second Employer",
  employerEin: "99-0000102",
  employerAddress: { line1: "202 Civic Center Plaza", city: "Irvine", state: "CA", zip: "92612" },
  employee: {
    firstName: PORTER_TAXPAYER.firstName,
    lastName: PORTER_TAXPAYER.lastName,
    ssn: PORTER_TAXPAYER.ssn,
    address: PORTER_TAXPAYER.address,
  },
  box1: 17168,
  box2: 3634,
  box3: 16898,
  box4: 1047,
  box5: 17168,
  box6: 249,
  box15: "CA",
  box16: 17168,
  box17: 1594,
};

export const PORTER_INTEREST: InterestFactValue = {
  payerName: "Pacific Savings Bank",
  payerTin: "99-0000103",
  box1: 215,
};

export const PORTER_MORTGAGE = {
  lenderName: "Coastal Home Mortgage",
  lenderTin: "99-0000104",
  lenderStreet: "400 Loan Plaza",
  lenderCityStateZip: "Irvine, CA 92614",
  box1: 11512,
  box2: 300000,
  box3: "01/15/2019",
};

const authorBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Author",
  code: "711510",
  address: { street: "100 Campus Dr", city: "Irvine", state: "CA", zip: "92612" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 3543,
  expenses: {},
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const childOne: DependentFactValue = {
  firstName: "Child1",
  lastName: "Porter",
  ssn: "400-00-0102",
  relationship: "Daughter",
  dob: "01/01/2012",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};

const childTwo: DependentFactValue = {
  firstName: "Child2",
  lastName: "Porter",
  ssn: "400-00-0103",
  relationship: "Son",
  dob: "01/01/2006",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: true,
  permanentlyDisabled: false,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: PORTER_USER_ID, taxYear: PORTER_TAX_YEAR, suffix, value });

export const porterFacts: TaxFactRow[] = [
  idFact("name.first", PORTER_TAXPAYER.firstName),
  idFact("name.last", PORTER_TAXPAYER.lastName),
  idFact("ssn", PORTER_TAXPAYER.ssn),
  idFact("dob", PORTER_TAXPAYER.dob),
  idFact("occupation", PORTER_TAXPAYER.occupation),
  idFact("address.street", PORTER_TAXPAYER.address.line1),
  idFact("address.city", PORTER_TAXPAYER.address.city),
  idFact("address.state", PORTER_TAXPAYER.address.state),
  idFact("address.zip", PORTER_TAXPAYER.address.zip),
  fact("identity", FILER_ITIN_KEYS.taxpayer, false, "Placeholder SSN in 400 range (not an ITIN)."),
  fact(
    "dependents",
    makeDependentFactKey("child-1"),
    childOne,
    `${FILED}: qualifying child dependent (name and SSN are placeholders).`,
  ),
  fact(
    "dependents",
    makeDependentFactKey("child-2"),
    childTwo,
    `${FILED}: full-time student dependent (name and SSN are placeholders).`,
  ),
  fact(
    "wages",
    makeW2FactKey("university-employer"),
    PORTER_W2_PRIMARY,
    "W-2 from University Employer (docs/01-university-employer-w2.pdf).",
  ),
  fact(
    "wages",
    makeW2FactKey("second-employer"),
    PORTER_W2_SECONDARY,
    "W-2 from Second Employer (docs/02-second-employer-w2.pdf).",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("pacific-savings"),
    PORTER_INTEREST,
    "Form 1099-INT from Pacific Savings Bank (docs/03-pacific-savings-1099-int.pdf).",
  ),
  fact(
    "self_employment",
    makeBusinessFactKey("author"),
    authorBusiness,
    `${FILED}: Schedule C Author activity, $3,543 gross receipts, no expenses.`,
  ),
  fact(
    "adjustments",
    ADJUSTMENT_KEYS.selfEmployedPlanDeduction,
    699,
    `${FILED}: Schedule 1 line 16 self-employed SEP/SIMPLE/qualified plan contribution.`,
  ),
  fact("medical", "medical.expenses_total", 0, `${FILED}: Schedule A line 1 blank ($0).`),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    `${FILED}: Schedule A line 5a comes entirely from W-2 box 17 ($28,094).`,
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    `${FILED}: no prior-year state tax balance paid in 2025.`,
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 7074, `${FILED}: Schedule A line 5b.`),
  fact(
    "state_local_tax",
    "state_local_tax.personal_property",
    245,
    `${FILED}: Schedule A line 5c.`,
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    PORTER_MORTGAGE.box1,
    "Form 1098 from Coastal Home Mortgage, box 1 (docs/04-coastal-home-1098.pdf).",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    PORTER_MORTGAGE.box2,
    "Form 1098 from Coastal Home Mortgage, box 2 (docs/04-coastal-home-1098.pdf).",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    PORTER_MORTGAGE.box3,
    "Form 1098 from Coastal Home Mortgage, box 3 (docs/04-coastal-home-1098.pdf).",
  ),
  fact("charitable", "charitable.cash", 0, `${FILED}: Schedule A line 11 blank ($0).`),
  fact("charitable", "charitable.noncash", 0, `${FILED}: Schedule A line 12 blank ($0).`),
  fact("charitable", "charitable.carryover", 0, `${FILED}: Schedule A line 13 blank ($0).`),
  fact(
    "state_local_tax",
    "state_local_tax.allocable_to_investment_income",
    20,
    `${FILED}: Form 8960 line 9b state income tax allocable to investment income.`,
  ),
];
