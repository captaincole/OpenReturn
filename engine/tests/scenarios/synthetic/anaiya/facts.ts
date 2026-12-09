/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * No input documents: Form 4684 has none, and the W-2 and Form 1098 facts are
 * the boxes as the documents would print them. The casualty, theft and Ponzi
 * scheme facts are her stated answers.
 */

import {
  MORTGAGE_KEYS,
  makeBusinessCasualtyEventFactKey,
  makeBusinessPropertySaleFactKey,
  makeCasualtyEventFactKey,
  makePonziTheftFactKey,
  makeW2FactKey,
  type BusinessCasualtyEventFactValue,
  type BusinessPropertySaleFactValue,
  type CasualtyEventFactValue,
  type PonziTheftFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ANAIYA_USER_ID = "anaiya-synthetic";
export const ANAIYA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Verbal, 2026-11-29";

export const ANAIYA = {
  firstName: "Anaiya",
  lastName: "Thornbury",
  ssn: "400-00-4684",
  street: "88 Palmetto Lane",
  city: "Tampa",
  state: "FL",
  zip: "33606",
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ANAIYA_USER_ID,
  taxYear: ANAIYA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ANAIYA_USER_ID, taxYear: ANAIYA_TAX_YEAR, suffix, value });

const address = { line1: ANAIYA.street, city: ANAIYA.city, state: ANAIYA.state, zip: ANAIYA.zip };

// W-2 from Bayshore Animal Hospital (made up). Florida has no income tax.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Bayshore Animal Hospital PA",
  employerEin: "00-0004684",
  employerAddress: { line1: "2400 Bayshore Boulevard", city: "Tampa", state: "FL", zip: "33629" },
  employee: { firstName: ANAIYA.firstName, lastName: ANAIYA.lastName, ssn: ANAIYA.ssn, address },
  box1: 185000,
  box2: 31000,
  box3: 176100,
  box4: 10918.2,
  box5: 185000,
  box6: 2682.5,
};

const place = { city: "Tampa", state: "FL", zip: "33606" };

/* Section A, copy 0: a burglary of her home, insured for more than basis (two gains). */
const burglary: CasualtyEventFactValue = {
  description: "Burglary",
  date: "06/14/2025",
  federallyDeclaredDisaster: false,
  qualifiedDisasterLoss: false,
  properties: [
    {
      // Not a collectible: a jewel or a gold piece would go on the 28% Rate Gain Worksheet.
      type: "Designer handbag",
      ...place,
      dateAcquired: "05/02/2012",
      costBasis: 4000,
      reimbursement: 9000,
      reimbursementReceived: 9000,
      gainNotRecognized: 0,
      fairMarketValueBefore: 9500,
      fairMarketValueAfter: 0,
      heldMoreThanOneYear: true,
      collectible: false,
    },
    {
      type: "Electric bicycle",
      ...place,
      dateAcquired: "02/10/2025",
      costBasis: 2500,
      reimbursement: 3100,
      reimbursementReceived: 3100,
      gainNotRecognized: 0,
      fairMarketValueBefore: 3100,
      fairMarketValueAfter: 0,
      heldMoreThanOneYear: false,
    },
  ],
};

/* Section A, copy 1: a federally declared hurricane damaged her boat. */
const hurricane: CasualtyEventFactValue = {
  description: "Hurricane",
  date: "10/09/2025",
  federallyDeclaredDisaster: true,
  femaDeclarationNumber: "DR-9921",
  qualifiedDisasterLoss: false,
  properties: [
    {
      type: "Boat",
      ...place,
      dateAcquired: "07/19/2019",
      costBasis: 18000,
      reimbursement: 9000,
      fairMarketValueBefore: 16000,
      fairMarketValueAfter: 4000,
      heldMoreThanOneYear: true,
    },
  ],
};

/* Section A, copy 2, and Section D: a 2026 tornado she elects to deduct on this return. */
const tornado: CasualtyEventFactValue = {
  description: "Tornado",
  date: "01/24/2026",
  federallyDeclaredDisaster: true,
  femaDeclarationNumber: "DR-9940",
  qualifiedDisasterLoss: false,
  precedingYearElection: {
    damagedPropertyAddress: "88 Palmetto Lane, Tampa, Hillsborough County, FL 33606",
  },
  properties: [
    {
      type: "Pergola",
      ...place,
      dateAcquired: "04/03/2018",
      costBasis: 3000,
      reimbursement: 0,
      fairMarketValueBefore: 2800,
      fairMarketValueAfter: 1000,
      heldMoreThanOneYear: true,
    },
  ],
};

/* Section B Part I on copy 1: one fire at the warehouse of her wound-down equipment business. */
const warehouseFire: BusinessCasualtyEventFactValue = {
  description: "Warehouse fire",
  date: "03/08/2025",
  properties: [
    {
      description: "Forklift, Tampa FL, acquired 01/15/2025",
      use: "trade_or_business",
      heldMoreThanOneYear: false,
      costBasis: 22000,
      reimbursement: 15000,
      fairMarketValueBefore: 24000,
      fairMarketValueAfter: 3000,
    },
    {
      description: "Rare coins held for investment, Tampa FL, acquired 01/02/2025",
      use: "income_producing",
      heldMoreThanOneYear: false,
      costBasis: 7500,
      reimbursement: 1000,
      fairMarketValueBefore: 8000,
      fairMarketValueAfter: 0,
      totallyDestroyed: true,
    },
    {
      description: "Gold bullion held for investment, Tampa FL, acquired 09/15/2016",
      use: "income_producing",
      heldMoreThanOneYear: true,
      costBasis: 12000,
      reimbursement: 84000,
      reimbursementReceived: 84000,
      fairMarketValueBefore: 84000,
      fairMarketValueAfter: 0,
      subjectToRecapture: false,
    },
    {
      description: "Delivery van, Tampa FL, acquired 06/01/2021",
      use: "trade_or_business",
      heldMoreThanOneYear: true,
      costBasis: 9000,
      reimbursement: 2000,
      fairMarketValueBefore: 14000,
      fairMarketValueAfter: 6000,
    },
  ],
};

/* Section C on copy 0, and Section B Part I on copy 0 (line 28 only). */
const ponzi: PonziTheftFactValue = {
  arrangement: {
    name: "Meridian Yield Partners LLC",
    tin: "00-0009402",
    address: "1200 Harbor Boulevard, Suite 400, Sarasota, FL 34236",
  },
  initialInvestment: 50000,
  subsequentInvestments: 20000,
  incomeReportedPriorYears: 8000,
  withdrawals: 13000,
  pursuesThirdPartyRecovery: false,
  actualRecovery: 5000,
  potentialInsuranceRecovery: 0,
  heldMoreThanOneYear: true,
};

/* Form 4797 Part I: a lot the business used for parking, sold at a loss. */
const lotSale: BusinessPropertySaleFactValue = {
  description: "Parking lot, Tampa FL",
  kind: "land",
  dateAcquired: "2015-03-01",
  dateSold: "2025-08-20",
  grossSalesPrice: 40000,
  costOrOtherBasis: 60000,
};

export const anaiyaFacts: TaxFactRow[] = [
  idFact("name.first", ANAIYA.firstName),
  idFact("name.last", ANAIYA.lastName),
  idFact("ssn", ANAIYA.ssn),
  idFact("dob", "08/11/1980"),
  idFact("address.street", ANAIYA.street),
  idFact("address.city", ANAIYA.city),
  idFact("address.state", ANAIYA.state),
  idFact("address.zip", ANAIYA.zip),
  idFact("occupation", "Veterinarian"),
  idFact("phone", "813-555-0146"),
  fact("wages", makeW2FactKey("bayshore-animal"), w2, "W-2 from Bayshore Animal Hospital PA."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    14200,
    "Form 1098 from Gulf Coast Savings, box 1.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    380000,
    "Form 1098 from Gulf Coast Savings, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "05/22/2017",
    "Form 1098 from Gulf Coast Savings, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 5600, "Hillsborough County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, `${VERBAL}: none.`),
  fact("medical", "medical.expenses_total", 0, `${VERBAL}: none worth listing.`),
  fact("charitable", "charitable.cash", 2500, "Animal shelter giving statement."),
  fact("charitable", "charitable.carryover", 0, `${VERBAL}: none.`),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    "Verbal: no state or local estimated tax paid in 2025.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    "Verbal: no earlier year's state or local tax paid in 2025.",
  ),
  fact(
    "charitable",
    "charitable.all_to_fifty_percent_organizations",
    true,
    "Verbal: every gift went to a public charity, church or government unit.",
  ),
  fact("charitable", "charitable.noncash", 0, `${VERBAL}: no gifts of property.`),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: employer plan.`),
  fact(
    "other",
    makeCasualtyEventFactKey("burglary"),
    burglary,
    `${VERBAL}: police report, insurer's letter.`,
  ),
  fact(
    "other",
    makeCasualtyEventFactKey("hurricane"),
    hurricane,
    `${VERBAL}: appraisal, insurer's letter.`,
  ),
  fact("other", makeCasualtyEventFactKey("tornado"), tornado, `${VERBAL}: contractor's estimate.`),
  fact(
    "other",
    makeBusinessCasualtyEventFactKey("warehouse-fire"),
    warehouseFire,
    `${VERBAL}: fire marshal report, insurer's letter, depreciation records.`,
  ),
  fact(
    "other",
    makePonziTheftFactKey("meridian"),
    ponzi,
    `${VERBAL}: account statements and the receiver's notice.`,
  ),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("parking-lot"),
    lotSale,
    `${VERBAL}: closing statement.`,
  ),
];
