/*
 * Publicly disclosed 2025 federal tax return (California Secretary of State
 * 2026 gubernatorial filing — Xavier Becerra & Carolyn Reyes). Sensitive PII
 * (SSNs, EINs, street addresses, rental property street addresses, employer
 * and account names) is replaced with placeholders. Document facts match the
 * synthetic PDFs in docs/ (generate-docs.ts).
 */

import {
  FILER_ITIN_KEYS,
  OTHER_INCOME_KEYS,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeForm8949BoxDecisionKey,
  makeInterestFactKey,
  makeRentalFactKey,
  makeRetirementDistributionFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DividendFactValue,
  type Form1099SFactValue,
  type InterestFactValue,
  type RentalFactValue,
  type RetirementDistributionFactValue,
  type TradeFactValue,
  type W2FactValue,
} from "../../../src/facts/index.js";
import type { TaxFactRow } from "../../../src/facts/rows.js";
import { identityFact } from "../../helpers/fixtureBuilders.js";

export const BECERRA_USER_ID = "becerra-verified";
export const BECERRA_TAX_YEAR = 2025;
export const BECERRA_RESIDENCE_TRADE_ID = "residence-sale-1";

const CREATED_AT = "2026-12-09T00:00:00Z";
const FILED = "Public 2025 federal return disclosure (README.md)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BECERRA_USER_ID,
  taxYear: BECERRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* The couple as the synthetic documents print them (generate-docs.ts reads this too). */
export const BECERRA_TAXPAYER = {
  firstName: "Xavier",
  lastName: "Becerra",
  ssn: "400-00-0301",
  dob: "01/26/1958",
  occupation: "Attorney",
  address: { line1: "300 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
};

export const BECERRA_SPOUSE = {
  firstName: "Carolyn",
  lastName: "Reyes",
  ssn: "400-00-0302",
  dob: "01/01/1959",
  occupation: "Physician",
};

/*
 * Two W-2s reconstructed from Form 1040 line 1a ($184,417), line 25a ($34,521),
 * Schedule SE line 8a ($19,043 and $176,100), Form 8959 line 1 ($271,060) &
 * line 19 ($4,398), Schedule 1 line 24f ($41, box 12 code H), and Schedule 2
 * line 17k ($116, box 12 code K).
 */
export const BECERRA_W2_XAVIER: W2FactValue = {
  owner: "taxpayer",
  employerName: "Public Sector Employer",
  employerEin: "99-0000301",
  employerAddress: { line1: "100 Independence Ave", city: "Sacramento", state: "CA", zip: "95814" },
  employee: {
    firstName: BECERRA_TAXPAYER.firstName,
    lastName: BECERRA_TAXPAYER.lastName,
    ssn: BECERRA_TAXPAYER.ssn,
    address: BECERRA_TAXPAYER.address,
  },
  box1: 19043,
  box2: 4521,
  box3: 19043,
  box4: 1181,
  box5: 19043,
  box6: 276,
  box12: [
    { code: "H", amount: 41 },
    { code: "K", amount: 116 },
  ],
  box13: { retirementPlan: true },
};

export const BECERRA_W2_CAROLYN: W2FactValue = {
  owner: "spouse",
  employerName: "Medical Group Employer",
  employerEin: "99-0000302",
  employerAddress: { line1: "250 Hospital Pkwy", city: "Sacramento", state: "CA", zip: "95816" },
  employee: {
    firstName: BECERRA_SPOUSE.firstName,
    lastName: BECERRA_SPOUSE.lastName,
    ssn: BECERRA_SPOUSE.ssn,
    address: BECERRA_TAXPAYER.address,
  },
  box1: 165374,
  box2: 30000,
  box3: 176100,
  box4: 10918,
  box5: 252017,
  box6: 4122,
  box13: { retirementPlan: true },
};

export const BECERRA_INTEREST: InterestFactValue = {
  payerName: "Sierra Savings Bank",
  payerTin: "99-0000303",
  box1: 23866,
};

export const BECERRA_DIVIDENDS: DividendFactValue = {
  payerName: "Capitol Brokerage",
  payerTin: "99-0000304",
  box1a: 7518,
  box1b: 2181,
  box2a: 26047,
  box2b: 1052,
};

export const BECERRA_PENSION: RetirementDistributionFactValue = {
  owner: "taxpayer",
  payerName: "Public Employees Retirement System",
  payerTin: "99-0000305",
  box1: 77723,
  box2a: 74988,
  box4: 3579,
  box7: "7",
  box7IraSepSimple: false,
};

export const BECERRA_1099_S: Form1099SFactValue = {
  filerName: "Capitol Title & Escrow",
  filerTin: "99-0000306",
  box1: "2025-06-01",
  box2: 2035000,
  box3: "500 Oak Residence Ln, Sacramento, CA 95814",
};

const residenceSale: TradeFactValue = {
  tradeId: BECERRA_RESIDENCE_TRADE_ID,
  description: "Personal residence",
  noShareCount: true,
  dateAcquired: "01/01/10",
  dateSold: "06/01/25",
  proceeds: 2035000,
  costBasis: 2295477,
  adjustmentCode: "L",
  adjustmentAmount: 260477,
};

const directorServices: BusinessFactValue = {
  owner: "spouse",
  activity: "Director Services",
  code: "621399",
  name: "Director Services",
  accountingMethod: "cash",
  materiallyParticipated: true,
  sellsGoods: false,
  paymentsRequire1099: false,
  grossReceipts: 153000,
  expenses: { travel: 294 },
  otherExpenses: [{ description: "Other", amount: 599 }],
  specifiedService: true,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const legalAdvisor: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Legal Advisor",
  code: "541990",
  name: "Legal Advisor",
  accountingMethod: "cash",
  materiallyParticipated: true,
  sellsGoods: false,
  paymentsRequire1099: false,
  grossReceipts: 19619,
  expenses: {
    insurance: 546,
    travel: 2444,
    deductibleMeals: 16,
  },
  otherExpenses: [{ description: "Other", amount: 1229 }],
  specifiedService: true,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const rental1: RentalFactValue = {
  owner: "joint",
  propertyType: "single_family",
  address: { street: "100 First Rental Ave", city: "Los Angeles", state: "CA", zip: "90001" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 32340,
  expenses: {
    insurance: 315,
    legalAndProfessional: 450,
    taxes: 2999,
    depreciationOrDepletion: 1767,
    other: 1031,
    otherDescription: "Gardening and travel",
  },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: true,
  tradeOrBusiness: false,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 48866,
};

const rental2: RentalFactValue = {
  owner: "joint",
  propertyType: "single_family",
  address: { street: "200 Second Rental Ave", city: "Los Angeles", state: "CA", zip: "90001" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 83400,
  expenses: {
    insurance: 751,
    legalAndProfessional: 450,
    mortgageInterest: 232,
    taxes: 7790,
    depreciationOrDepletion: 5559,
    other: 4693,
    otherDescription: "Gardening, repairs, amortization",
  },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: true,
  tradeOrBusiness: false,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 152846,
};

const rental3: RentalFactValue = {
  owner: "joint",
  propertyType: "single_family",
  address: { street: "300 Third Rental Ave", city: "Los Angeles", state: "CA", zip: "90001" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 30252,
  expenses: {
    advertising: 695,
    legalAndProfessional: 450,
    mortgageInterest: 4058,
    repairs: 1270,
    supplies: 21,
    taxes: 6083,
    utilities: 129,
    depreciationOrDepletion: 9087,
    other: 7653,
    otherDescription: "Association dues, repairs, amortization",
  },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: true,
  tradeOrBusiness: false,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 249885,
};

const rental4: RentalFactValue = {
  owner: "joint",
  propertyType: "single_family",
  address: { street: "400 Fourth Rental Ave", city: "Los Angeles", state: "CA", zip: "90001" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 34155,
  expenses: {
    insurance: 755,
    legalAndProfessional: 450,
    mortgageInterest: 5286,
    taxes: 7085,
    depreciationOrDepletion: 10247,
    other: 1559,
    otherDescription: "Association dues, amortization",
  },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  qualifiedBusiness: true,
  tradeOrBusiness: false,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 281785,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BECERRA_USER_ID, taxYear: BECERRA_TAX_YEAR, suffix, value });

export const becerraFacts: TaxFactRow[] = [
  idFact("name.first", BECERRA_TAXPAYER.firstName),
  idFact("name.last", BECERRA_TAXPAYER.lastName),
  idFact("ssn", BECERRA_TAXPAYER.ssn),
  idFact("dob", BECERRA_TAXPAYER.dob),
  idFact("occupation", BECERRA_TAXPAYER.occupation),
  idFact("address.street", BECERRA_TAXPAYER.address.line1),
  idFact("address.city", BECERRA_TAXPAYER.address.city),
  idFact("address.state", BECERRA_TAXPAYER.address.state),
  idFact("address.zip", BECERRA_TAXPAYER.address.zip),
  fact("identity", FILER_ITIN_KEYS.taxpayer, false, "Placeholder SSN in 400 range (not an ITIN)."),
  fact("identity", SPOUSE_KEYS.firstName, BECERRA_SPOUSE.firstName, FILED),
  fact("identity", SPOUSE_KEYS.lastName, BECERRA_SPOUSE.lastName, FILED),
  fact("identity", SPOUSE_KEYS.ssn, BECERRA_SPOUSE.ssn, "Placeholder SSN."),
  fact("identity", SPOUSE_KEYS.dob, BECERRA_SPOUSE.dob, FILED),
  fact("identity", SPOUSE_KEYS.occupation, BECERRA_SPOUSE.occupation, FILED),
  fact("identity", FILER_ITIN_KEYS.spouse, false, "Placeholder SSN in 400 range (not an ITIN)."),

  fact(
    "wages",
    makeW2FactKey("public_sector"),
    BECERRA_W2_XAVIER,
    "W-2 from Public Sector Employer (docs/01-public-sector-employer-w2.pdf).",
  ),
  fact(
    "wages",
    makeW2FactKey("medical_group"),
    BECERRA_W2_CAROLYN,
    "W-2 from Medical Group Employer (docs/02-medical-group-employer-w2.pdf).",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("sierra_savings"),
    BECERRA_INTEREST,
    "Form 1099-INT from Sierra Savings Bank (docs/03-sierra-savings-1099-int.pdf).",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("capitol_brokerage"),
    BECERRA_DIVIDENDS,
    "Form 1099-DIV from Capitol Brokerage (docs/04-capitol-brokerage-1099-div.pdf).",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("public_retirement", "p1"),
    BECERRA_PENSION,
    "Form 1099-R from Public Employees Retirement System (docs/05-public-retirement-1099-r.pdf).",
  ),
  fact(
    "investment_income",
    makeTradeFactKey("home_sale", BECERRA_RESIDENCE_TRADE_ID),
    residenceSale,
    "Form 1099-S from Capitol Title & Escrow (docs/06-capitol-escrow-1099-s.pdf); nondeductible personal loss (code L).",
  ),
  fact(
    "other_income",
    OTHER_INCOME_KEYS.nonqualifiedPensionNotOnW2,
    29854,
    `${FILED}: Schedule 1 line 8t nonqualified deferred compensation / 457 plan.`,
  ),

  // Two Schedule C businesses (both SSTB above phase-out -> excluded from Form 8995-A Part I)
  fact(
    "self_employment",
    makeBusinessFactKey("director_services"),
    directorServices,
    `${FILED}: Spouse Schedule C (Director Services, net profit $152,107).`,
  ),
  fact(
    "self_employment",
    makeBusinessFactKey("legal_advisor"),
    legalAdvisor,
    `${FILED}: Taxpayer Schedule C (Legal Advisor, net profit $15,384).`,
  ),

  // Four Schedule E Part I rental properties (multi-copy Schedule E + multi-copy Form 8995-A)
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${FILED}: Schedule E line A No.`),
  fact(
    "rental",
    RENTAL_KEYS.realEstateProfessional,
    false,
    `${FILED}: not a real estate professional.`,
  ),
  fact(
    "rental",
    makeRentalFactKey("sfr_1"),
    rental1,
    `${FILED}: Schedule E Part I Property A ($25,778 net, $48,866 UBIA).`,
  ),
  fact(
    "rental",
    makeRentalFactKey("sfr_2"),
    rental2,
    `${FILED}: Schedule E Part I Property B ($63,925 net, $152,846 UBIA).`,
  ),
  fact(
    "rental",
    makeRentalFactKey("sfr_3"),
    rental3,
    `${FILED}: Schedule E Part I Property C ($806 net, $249,885 UBIA).`,
  ),
  fact(
    "rental",
    makeRentalFactKey("sfr_4"),
    rental4,
    `${FILED}: Schedule E Part I Property D ($8,773 net, $281,785 UBIA).`,
  ),

  // Estimated tax payments ($100,800)
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("q1"),
    { date: "2025-04-15", amount: 25200 },
    `${FILED}: Q1 estimated payment.`,
  ),
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("q2"),
    { date: "2025-06-15", amount: 25200 },
    `${FILED}: Q2 estimated payment.`,
  ),
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("q3"),
    { date: "2025-09-15", amount: 25200 },
    `${FILED}: Q3 estimated payment.`,
  ),
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("q4"),
    { date: "2026-01-15", amount: 25200 },
    `${FILED}: Q4 estimated payment.`,
  ),
];

export const BECERRA_FORM_8949_BOX_KEY = makeForm8949BoxDecisionKey(BECERRA_RESIDENCE_TRADE_ID);
