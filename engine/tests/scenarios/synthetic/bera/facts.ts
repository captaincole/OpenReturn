/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the documents would print them, her
 * business's books, and her answers.
 */

import {
  ADJUSTMENT_KEYS,
  GUAM_CNMI_ALLOCATION_KEY,
  OTHER_INCOME_KEYS,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeGovernmentPaymentsFactKey,
  makeInterestFactKey,
  makeSelfEmployedHealthPlanFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DividendFactValue,
  type GovernmentPaymentsFactValue,
  type GuamCnmiAllocationFactValue,
  type InterestFactValue,
  type SelfEmployedHealthPlanFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BERA_USER_ID = "bera-synthetic";
export const BERA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Bera, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BERA_USER_ID,
  taxYear: BERA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BERA = {
  firstName: "Bera",
  lastName: "Talmadge",
  ssn: "400-00-5074",
  street: "2218 West Riverbend Lane",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

const address = { line1: BERA.street, city: BERA.city, state: BERA.state, zip: BERA.zip };
const employee = { firstName: BERA.firstName, lastName: BERA.lastName, ssn: BERA.ssn, address };
const BUSINESS_KEY = makeBusinessFactKey("talmadge-reef-surveys");

// Her W-2 from a Spokane employer (made up): January to May, in Washington.
const spokaneW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Waters Lab LLC",
  employerEin: "00-0005074",
  employerAddress: {
    line1: "410 North Division Street",
    city: "Spokane",
    state: "WA",
    zip: "99202",
  },
  employee,
  box1: 21000,
  box2: 1680,
  box3: 21000,
  box4: 1302,
  box5: 21000,
  box6: 304.5,
  box13: { retirementPlan: false },
};

// Her Form W-2GU from a Guam employer (made up): June to September, in Guam; box 2 is Guam income tax.
const guamW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Marianas Coastal Restoration Inc",
  employerEin: "00-0005075",
  employerAddress: { line1: "152 Marine Corps Drive", city: "Hagatna", state: "GU", zip: "96910" },
  employee,
  box1: 16000,
  box2: 1450,
  box3: 16000,
  box4: 992,
  box5: 16000,
  box6: 232,
  box13: { retirementPlan: false },
};

const guamBank: InterestFactValue = { payerName: "Bank of Hagatna", box1: 640.4, box2: 35 };
const cnmiBank: InterestFactValue = { payerName: "Saipan Savings Bank", box1: 210.15 };
const guamDividends = {
  payerName: "Tumon Bay Holdings Corp",
  box1a: 380,
  box1b: 0,
} as DividendFactValue;
const guamUnemployment: GovernmentPaymentsFactValue = {
  payerName: "Guam Department of Labor",
  box1: 1900,
};

/* Her reef survey practice (Schedule C); a third of the receipts are for CNMI clients. */
const reefSurveys: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Environmental consulting",
  code: "541620",
  name: "Talmadge Reef Surveys",
  address: { street: BERA.street, city: BERA.city, state: BERA.state, zip: BERA.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 30000,
  expenses: { supplies: 2600, travel: 1400 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const healthPlan: SelfEmployedHealthPlanFactValue = {
  description: "Cascade Mutual individual PPO",
  establishedUnder: { kind: "schedule_c", factKey: BUSINESS_KEY },
  healthPremiums: 2400,
  throughMarketplace: false,
};

const traditionalIra: TraditionalIraFactValue = { contributions: 4000 };

/*
 * Form 5074, as she states it. She is a U.S. citizen and lived in Spokane:
 * not a bona fide resident of Guam or the CNMI.
 */
export const beraAllocation: GuamCnmiAllocationFactValue = {
  usCitizenOrResident: true,
  bonaFideResidentAllYear: false,
  guam: {
    wages: 16000,
    interest: 640.4,
    dividends: 380,
    alimonyReceived: 4800,
    unemployment: 1900,
    earlyWithdrawalPenalty: 35,
    otherWithholding: 1450,
  },
  cnmi: {
    interest: 210.15,
    business: { amount: 10400, grossIncome: 12000 },
    selfEmploymentIncome: 10400,
    otherIncome: [{ description: "Saipan reef photo prize", amount: 750 }],
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BERA_USER_ID, taxYear: BERA_TAX_YEAR, suffix, value });

export const beraFacts: TaxFactRow[] = [
  idFact("name.first", BERA.firstName),
  idFact("name.last", BERA.lastName),
  idFact("ssn", BERA.ssn),
  idFact("dob", "03/09/1986"),
  idFact("address.street", BERA.street),
  idFact("address.city", BERA.city),
  idFact("address.state", BERA.state),
  idFact("address.zip", BERA.zip),
  idFact("occupation", "Marine biologist"),
  idFact("phone", "509-555-0174"),
  fact("wages", makeW2FactKey("inland-waters-lab"), spokaneW2, "W-2, Inland Waters Lab LLC."),
  fact(
    "wages",
    makeW2FactKey("marianas-coastal"),
    guamW2,
    "W-2GU, Marianas Coastal Restoration Inc.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("bank-of-hagatna"),
    guamBank,
    "1099-INT, Bank of Hagatna.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("saipan-savings"),
    cnmiBank,
    "1099-INT, Saipan Savings Bank.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("tumon-bay-holdings"),
    guamDividends,
    "1099-DIV, Tumon Bay Holdings Corp.",
  ),
  fact(
    "other",
    makeGovernmentPaymentsFactKey("guam-dol", "unemployment-2025"),
    guamUnemployment,
    "1099-G, Guam Department of Labor.",
  ),
  fact(
    "self_employment",
    BUSINESS_KEY,
    reefSurveys,
    `${VERBAL}: her books for Talmadge Reef Surveys.`,
  ),
  fact(
    "health_coverage",
    makeSelfEmployedHealthPlanFactKey("cascade-ppo"),
    healthPlan,
    `${VERBAL}: Cascade Mutual premium statements.`,
  ),
  fact(
    "other",
    ADJUSTMENT_KEYS.selfEmployedPlanDeduction,
    3000,
    `${VERBAL}: SEP-IRA, Pub. 560 worksheet.`,
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("taxpayer"),
    traditionalIra,
    `${VERBAL}: IRA statement.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceived,
    4800,
    `${VERBAL}: alimony from her former spouse, a bona fide resident of Guam.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceivedAgreementDate,
    "2017-06-14",
    `${VERBAL}: decree date.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes,
    false,
    `${VERBAL}: the agreement was never changed.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.prizesAndAwards,
    750,
    `${VERBAL}: a photo contest prize in Saipan.`,
  ),
  fact("foreign", GUAM_CNMI_ALLOCATION_KEY, beraAllocation, `${VERBAL}: Form 5074 worksheet.`),
];
