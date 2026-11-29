/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the business's amounts are what Paedrig states from his books,
 * and the Schedule R amounts are his own split of each kind of sale.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_RESIDENCY_FACT_KEYS,
  caCaliforniaAmountKey,
  makeBusinessFactKey,
  makeCaApportioningBusinessKey,
  type BusinessFactValue,
  type CaApportioningBusinessFactValue,
  type CaResidencyFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const PAEDRIG_USER_ID = "paedrig-integration";
export const PAEDRIG_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: PAEDRIG_USER_ID,
  taxYear: PAEDRIG_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const PAEDRIG = {
  firstName: "Paedrig",
  lastName: "Corvane",
  ssn: "400-00-6118",
  street: "1450 Mayberry Drive",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const SURVEY_ID = "corvane-survey";

/* A land survey and mapping firm in Reno with a field office in Truckee, California. */
const survey: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Land surveying and mapping",
  code: "541370",
  name: "Corvane Survey and Mapping",
  address: { street: "300 Harvard Way", city: "Reno", state: "NV", zip: "89502" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 500_000,
  expenses: {
    wages: 230_000,
    rentOtherProperty: 48_000,
    supplies: 26_000,
    insurance: 12_000,
    travel: 14_000,
    utilities: 9_000,
    legalAndProfessional: 6_000,
    office: 5_000,
  },
  specifiedService: false,
};

/*
 * Schedule R: the firm's gross receipts of $500,000, by kind, everywhere and
 * in California. Printed survey plats are its tangible sales; survey work,
 * map data licenses, drone rentals and training fees are its other receipts.
 */
const apportioning: CaApportioningBusinessFactValue = {
  businessId: SURVEY_ID,
  businessIncome: 150_000,
  qualifiedBusinessActivity: false,
  sales: {
    tangibleEverywhere: 60_000,
    shippedFromOutsideToCalifornia: 14_000,
    shippedFromWithinToCalifornia: 6_000,
    shippedFromCaliforniaToUsGovernment: 3_000,
    shippedFromCaliforniaToUntaxedState: 2_000,
    otherReceiptsEverywhere: 440_000,
    servicesCalifornia: 120_000,
    intangiblesCalifornia: 18_000,
    rentalLeasingCalifornia: 9_000,
    otherReceiptsCalifornia: 4_000,
  },
  questionnaire: {
    californiaActivities: "Land surveys for California clients from a field office in Truckee",
    usGovernmentSalesIncluded: true,
    untaxedStateSalesIncluded: true,
    reasonableApproximationUsed: true,
    approximationDescription: "Map data licenses by the client's billing address",
    approximationMethodChanged: true,
    newMethodDescription: "Billing address, in place of the project site",
    itemsTreatedConsistently: true,
    apportionmentMethodChanged: true,
    methodChangeExplanation:
      "Drone rentals are now assigned by where the drone is used, not by where the client is billed.",
    californiaDestinationSalesIncluded: true,
    ultimateDestinationSalesIncluded: true,
  },
};

/* Part I: a Nevada resident all year; 64 workdays at the Truckee office. */
const residency: CaResidencyFactValue = {
  residency: "nonresident",
  domicileState: "NV",
  nonresidentAllYearState: "NV",
  daysInCalifornia: 64,
  ownedCaliforniaProperty: false,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: PAEDRIG_USER_ID, taxYear: PAEDRIG_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const paedrigFacts: TaxFactRow[] = [
  idFact("name.first", PAEDRIG.firstName),
  idFact("name.last", PAEDRIG.lastName),
  idFact("ssn", PAEDRIG.ssn),
  idFact("dob", "03/14/1976"),
  idFact("address.street", PAEDRIG.street),
  idFact("address.city", PAEDRIG.city),
  idFact("address.state", PAEDRIG.state),
  idFact("address.zip", PAEDRIG.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "775-555-0148"),
  fact(
    "self_employment",
    makeBusinessFactKey(SURVEY_ID),
    survey,
    `${VERBAL}: the firm's 2025 books.`,
  ),
  fact(
    "state_local_tax",
    makeCaApportioningBusinessKey(SURVEY_ID),
    apportioning,
    `${VERBAL}: the firm's sales by kind and by place, from its invoices.`,
  ),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: a marketplace plan in Nevada all year.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: self-employed for California too.`,
  ),
  fact("identity", CA_RESIDENCY_FACT_KEYS.taxpayer, residency, `${VERBAL}: residency and days.`),
  /* Column E: the firm's California share, Schedule R line 18b. */
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("b3"),
    52_800,
    `${VERBAL}: Schedule R line 18b, 35.2% of $150,000.`,
  ),
  /* Section C line 15: the deductible part of self-employment tax in the same share, 52,800 / 150,000 of $10,597. */
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("c15"),
    3_730,
    `${VERBAL}: the California share of the self-employment tax deduction.`,
  ),
];
