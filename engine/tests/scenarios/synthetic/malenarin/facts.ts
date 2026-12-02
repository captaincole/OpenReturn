/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the documents would print them, her
 * business's books, and her answers.
 */

import {
  ADJUSTMENT_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_RESIDENCY_FACT_KEYS,
  CA_SCHEDULE_CA_TEXT_KEYS,
  OTHER_INCOME_KEYS,
  caCaliforniaAmountKey,
  makeBusinessFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeSaversCreditFactKey,
  makeSelfEmployedHealthPlanFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaResidencyFactValue,
  type InterestFactValue,
  type RetirementDistributionFactValue,
  type SaversCreditFactValue,
  type SelfEmployedHealthPlanFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MALENARIN_USER_ID = "malenarin-synthetic";
export const MALENARIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";
const VERBAL = "Stated by Malenarin, 2026-12-02";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MALENARIN_USER_ID,
  taxYear: MALENARIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MALENARIN = {
  firstName: "Malenarin",
  lastName: "Tervayne",
  ssn: "400-00-5401",
  street: "618 Granite Street",
  city: "Ashland",
  state: "OR",
  zip: "97520",
};

const address = {
  line1: MALENARIN.street,
  city: MALENARIN.city,
  state: MALENARIN.state,
  zip: MALENARIN.zip,
};
const employee = {
  firstName: MALENARIN.firstName,
  lastName: MALENARIN.lastName,
  ssn: MALENARIN.ssn,
  address,
};
const BUSINESS_KEY = makeBusinessFactKey("tervayne-trail-design");

/* A part-time job with a Yreka engineering firm: 40% of the days were worked in California. */
const yrekaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Siskiyou Ridge Engineering Inc",
  employerEin: "00-0005401",
  employerAddress: { line1: "210 South Oregon Street", city: "Yreka", state: "CA", zip: "96097" },
  employee,
  box1: 24000,
  box2: 1900,
  box3: 24000,
  box4: 1488,
  box5: 24000,
  box6: 348,
  box13: { retirementPlan: false },
  box15: "CA",
  box16: 9600,
  box17: 210,
};

/* A savings certificate cashed early: box 2 is the penalty. */
const creditUnion: InterestFactValue = {
  payerName: "Rogue Valley Credit Union",
  box1: 1250,
  box2: 180,
};

/* A pension from her years with a California county. */
const pension: RetirementDistributionFactValue = {
  payerName: "Shasta County Employees Retirement Plan",
  payerTin: "00-0005403",
  owner: "taxpayer",
  box1: 6000,
  box2a: 6000,
  box7: "7",
  box7IraSepSimple: false,
};

/* Her trail design practice (Schedule C): $16,000 of the $40,000 profit is work on California trails. */
const trailDesign: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Trail design and consulting",
  code: "541320",
  name: "Tervayne Trail Design",
  address: {
    street: MALENARIN.street,
    city: MALENARIN.city,
    state: MALENARIN.state,
    zip: MALENARIN.zip,
  },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 52000,
  expenses: { supplies: 5000, travel: 4000, advertising: 3000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const healthPlan: SelfEmployedHealthPlanFactValue = {
  description: "Klamath Basin Health individual plan",
  establishedUnder: { kind: "schedule_c", factKey: BUSINESS_KEY },
  healthPremiums: 4800,
  throughMarketplace: false,
};

const traditionalIra: TraditionalIraFactValue = { contributions: 7000 };
const savers: SaversCreditFactValue = {
  fullTimeStudent: false,
  claimedAsDependent: false,
  otherDistributions: 0,
};

/* Part I: an Oregon resident all year, 92 days in California for work. */
const residency: CaResidencyFactValue = {
  residency: "nonresident",
  domicileState: "OR",
  nonresidentAllYearState: "OR",
  daysInCalifornia: 92,
  ownedCaliforniaProperty: false,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MALENARIN_USER_ID, taxYear: MALENARIN_TAX_YEAR, suffix, value });

const documents: TaxFactRow[] = [
  fact("wages", makeW2FactKey("siskiyou-ridge"), yrekaW2, "W-2, Siskiyou Ridge Engineering Inc."),
  fact(
    "investment_income",
    makeInterestFactKey("rogue-valley-cu"),
    creditUnion,
    "1099-INT, Rogue Valley Credit Union.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("shasta-county", "pension"),
    pension,
    "1099-R, Shasta County Employees Retirement Plan.",
  ),
];

const answers: TaxFactRow[] = [
  fact("self_employment", BUSINESS_KEY, trailDesign, `${VERBAL}: her books for 2025.`),
  fact(
    "health_coverage",
    makeSelfEmployedHealthPlanFactKey("klamath-basin"),
    healthPlan,
    `${VERBAL}: premium statements.`,
  ),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: her own plan all year.`,
  ),
  fact(
    "other",
    ADJUSTMENT_KEYS.selfEmployedPlanDeduction,
    5000,
    `${VERBAL}: SEP-IRA, Pub. 560 worksheet.`,
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("taxpayer"),
    traditionalIra,
    `${VERBAL}: IRA statement.`,
  ),
  fact(
    "retirement",
    makeSaversCreditFactKey("taxpayer"),
    savers,
    `${VERBAL}: not a student, no one claims her, no other distributions.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceived,
    4800,
    `${VERBAL}: alimony from her first marriage.`,
  ),
  fact("other", OTHER_INCOME_KEYS.alimonyReceivedAgreementDate, "2014-05-20", `${VERBAL}: decree.`),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes,
    false,
    `${VERBAL}: never changed.`,
  ),
  fact("other", ADJUSTMENT_KEYS.alimonyPaid, 12000, `${VERBAL}: alimony to her second spouse.`),
  fact("other", ADJUSTMENT_KEYS.alimonyRecipientSsn, "400-00-5404", `${VERBAL}: recipient's SSN.`),
  fact("other", ADJUSTMENT_KEYS.alimonyPaidAgreementDate, "2017-09-12", `${VERBAL}: decree.`),
  fact(
    "state_local_tax",
    CA_SCHEDULE_CA_TEXT_KEYS.alimonyRecipientLastName,
    "Brannock",
    `${VERBAL}: the recipient's last name.`,
  ),
  fact("other", ADJUSTMENT_KEYS.alimonyPaidAgreementExcludes, false, `${VERBAL}: never changed.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: self-employed for California too.`,
  ),
  fact("identity", CA_RESIDENCY_FACT_KEYS.taxpayer, residency, `${VERBAL}: residency and days.`),
  /* Column E: the California part of each line she states. */
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("1a"),
    9600,
    `${VERBAL}: W-2 box 16, the days worked in California.`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("2b"),
    0,
    `${VERBAL}: an Oregon savings account, not used in a California business.`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("b3"),
    16000,
    `${VERBAL}: the profit of her work on California trails, from her invoices.`,
  ),
];

export const malenarinFacts: TaxFactRow[] = [
  idFact("name.first", MALENARIN.firstName),
  idFact("name.last", MALENARIN.lastName),
  idFact("ssn", MALENARIN.ssn),
  idFact("dob", "07/22/1964"),
  idFact("address.street", MALENARIN.street),
  idFact("address.city", MALENARIN.city),
  idFact("address.state", MALENARIN.state),
  idFact("address.zip", MALENARIN.zip),
  idFact("occupation", "Trail designer"),
  idFact("phone", "541-555-0154"),
  ...documents,
  ...answers,
];
