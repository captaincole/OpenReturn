/*
 * A made-up former long-term resident who expatriated in 2021 and files the
 * annual Form 8854 for 2025 (README.md): every name and amount is invented. No
 * input documents: the W-2 and the 1099-R are the boxes as the documents would
 * print them, and the Form 8854 answers are stated.
 */

import {
  EXPATRIATION_ANNUAL_KEY,
  EXPATRIATION_GENERAL_KEY,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type ExpatriationAnnualValue,
  type ExpatriationGeneralValue,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ISHARA_USER_ID = "ishara-integration";
export const ISHARA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ISHARA_USER_ID,
  taxYear: ISHARA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ISHARA = {
  firstName: "Ishara",
  lastName: "Corvane",
  ssn: "400-00-8855",
  street: "4410 Bellaire Boulevard",
  city: "Houston",
  state: "TX",
  zip: "77401",
};

const address = { line1: ISHARA.street, city: ISHARA.city, state: ISHARA.state, zip: ISHARA.zip };

// Ishara's W-2 from Bayou Grid Engineering (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Bayou Grid Engineering LLC",
  employerEin: "00-0008855",
  employerAddress: { line1: "1200 Smith Street", city: "Houston", state: "TX", zip: "77002" },
  employee: { firstName: ISHARA.firstName, lastName: ISHARA.lastName, ssn: ISHARA.ssn, address },
  box1: 145000,
  box2: 26000,
  box3: 145000,
  box4: 8990,
  box5: 145000,
  box6: 2102.5,
};

// 1099-R from Lone Star Retirement Trust (made up): a normal 401(k) distribution, code 7.
const distribution: RetirementDistributionFactValue = {
  payerName: "Lone Star Retirement Trust",
  planName: "Brazos Analytics 401(k) Plan",
  owner: "taxpayer",
  box1: 36000,
  box2a: 36000,
  box4: 7200,
  box7: "7",
  box7IraSepSimple: false,
};

// Part I: a long-term resident who began to be treated as a U.K. resident under the treaty.
const general: ExpatriationGeneralValue = {
  status: "long_term_resident_treaty",
  expatriationDate: "2021-07-01",
  mailingAddress: [
    `${ISHARA.street}, ${ISHARA.city}, ${ISHARA.state} ${ISHARA.zip}`,
    "Tel. 713-555-0185",
  ],
  citizenships: [{ country: "Sri Lanka", date: "1962-03-19" }],
  lawfulPermanentResidentDate: "2008-02-14",
  greenCardRelinquishedDate: "2023-01-10",
};

// Part III: two properties with tax deferred on her 2021 Form 8854, a 401(k) and a family trust.
const annual: ExpatriationAnnualValue = {
  deferredProperties: [
    {
      description: "Shares of Brazos Analytics Inc",
      priorGainOrLoss: 420000,
      priorTaxDeferred: 84300,
    },
    {
      description: "Rental house, 3110 Kirby Dr, Houston",
      priorGainOrLoss: 260000,
      priorTaxDeferred: 52180,
    },
  ],
  hasEligibleDeferredCompensation: true,
  eligibleDeferredCompensationDistributions: [{ amount: 36000, withheld: 7200 }],
  isNongrantorTrustBeneficiary: true,
  nongrantorTrustDistributions: [],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ISHARA_USER_ID, taxYear: ISHARA_TAX_YEAR, suffix, value });

export const isharaFacts: TaxFactRow[] = [
  idFact("name.first", ISHARA.firstName),
  idFact("name.last", ISHARA.lastName),
  idFact("ssn", ISHARA.ssn),
  idFact("dob", "03/19/1962"),
  idFact("address.street", ISHARA.street),
  idFact("address.city", ISHARA.city),
  idFact("address.state", ISHARA.state),
  idFact("address.zip", ISHARA.zip),
  idFact("occupation", "Electrical engineer"),
  idFact("phone", "713-555-0185"),
  fact("wages", makeW2FactKey("bayou-grid"), w2, "W-2 from Bayou Grid Engineering LLC."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("lone-star-retirement", "code-7"),
    distribution,
    "1099-R from Lone Star Retirement Trust, a normal distribution.",
  ),
  fact("foreign", EXPATRIATION_GENERAL_KEY, general, "Stated by Ishara; her 2021 Form 8854."),
  fact(
    "foreign",
    EXPATRIATION_ANNUAL_KEY,
    annual,
    "Stated by Ishara from her 2021 Form 8854: no disposition and no trust distribution in 2025.",
  ),
];
