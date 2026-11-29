/*
 * A made-up taxpayer (README.md): every name, amount and position is invented.
 * No input documents: the K-1 fact holds the boxes as the form would print
 * them, and the business and the two regulation disclosures are her own
 * answers.
 */

import {
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeRegulationDisclosureFactKey,
  type BusinessFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type RegulationDisclosureFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const SELANDE_USER_ID = "selande-synthetic";
export const SELANDE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SELANDE_USER_ID,
  taxYear: SELANDE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SELANDE = {
  firstName: "Selande",
  lastName: "Varrowmere",
  ssn: "400-00-8275",
  street: "2716 Pecan Hollow Ln",
  city: "Fort Worth",
  state: "TX",
  zip: "76109",
};

/* Her consulting business. Line 16b is only the interest on a 2023 tax deficiency. */
const business: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Data analysis consulting",
  code: "541990",
  name: "Varrowmere Data Consulting",
  address: { street: SELANDE.street, city: SELANDE.city, state: SELANDE.state, zip: SELANDE.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 184000,
  expenses: {
    otherInterest: 2840,
    legalAndProfessional: 3200,
    office: 1900,
    supplies: 1150,
  },
  otherExpenses: [
    { description: "Data science certificate program", amount: 6500 },
    { description: "Software subscriptions", amount: 2400 },
  ],
  specifiedService: false,
};

export const STORAGE_ID = "brazos-bend-storage";
export const STORAGE_EIN = "00-0008275";

/* A self-storage partnership where she is a limited partner. Box 1 is a loss. */
const storageK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Brazos Bend Storage Partners LP",
  entityEin: STORAGE_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: 10,
  lossPercent: 10,
  capitalPercent: 10,
  boxes: [{ box: "1", amount: -18400 }],
};

/* Her position: she materially participates (the disclosed position below). */
const holding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 60000,
};

const INTEREST_EXPLANATION = [
  "In 2025 I paid $2,840 of interest to the IRS on a deficiency in my 2023 income tax.",
  "The whole deficiency came from an error in the gross receipts of my consulting business, a sole proprietorship, on my 2023 Schedule C.",
  "I deducted the interest as a business expense on Schedule C, line 16b.",
  "Temporary Regulations section 1.163-9T(b)(2)(i)(A) treats interest on an individual's income tax deficiency as personal interest, even when the deficiency comes from a trade or business.",
  "I believe that this regulation is invalid: section 163(h)(2)(A) excludes from personal interest any interest properly allocable to a trade or business, and the regulation reads that exclusion out of the statute for this one kind of interest.",
].join(" ");

const EDUCATION_EXPLANATION = [
  "In 2025 I paid $6,500 for a data science certificate program at a community college: tuition, course fees and books.",
  "I have worked as a data analysis consultant since 2019, and the program improves the skills I use in that work.",
  "I deducted the cost on Schedule C, line 27b, as part of the other expenses in Part V.",
  "Regulations section 1.162-5(b)(3)(i) disallows the cost of education that qualifies an individual for a new trade or business, and the certificate may qualify me for work as a data scientist.",
  "I believe that this regulation is invalid as applied to me: section 162(a) allows the ordinary and necessary expenses of carrying on my trade, and the regulation disallows them because of work that I do not do.",
].join(" ");

const STORAGE_EXPLANATION = [
  "I am a limited partner in Brazos Bend Storage Partners LP, which owns and runs two self-storage centers in Waco, Texas.",
  "In 2025 I worked 640 hours in the business: I managed both sites, hired and supervised the staff, and set the rental rates.",
  "Its Schedule K-1 (Form 1065) reports an ordinary business loss of $18,400 in box 1, which I treat as a nonpassive loss on Schedule E, Part II.",
  "Temporary Regulations section 1.469-5T(e)(2) lets a limited partner materially participate only under tests (1), (5) or (6) of section 1.469-5T(a); I meet test (1) only with my hours and the other limited partners' hours counted together, so the regulation makes the loss passive.",
  'I believe that this regulation is invalid as applied to me: section 469(h)(2) treats a limited partner as not materially participating only "except as provided in regulations", and the regulation ignores the hours that I actually work.',
].join(" ");

/* Form 8275-R number 1: her own two items, with no entity. */
const ownItems: RegulationDisclosureFactValue = {
  items: [
    {
      regulationSection: "1.163-9T(b)(2)(i)(A)",
      itemName: "Interest",
      description:
        "Interest paid in 2025 on a 2023 income tax deficiency from the consulting business",
      formOrSchedule: "Sch C",
      lineNumber: "16b",
      amountFieldId: "schedule-c.0.line.16b",
      explanation: INTEREST_EXPLANATION,
    },
    {
      regulationSection: "1.162-5(b)(3)(i)",
      itemName: "Education",
      description:
        "Data science certificate program at Trinity Bluff Community College: tuition, course fees and books (part of line 27b)",
      formOrSchedule: "Sch C",
      lineNumber: "27b",
      amount: 6500,
      explanation: EDUCATION_EXPLANATION,
    },
  ],
};

/* Form 8275-R number 2: the pass-through item from the storage partnership. */
const partnershipItems: RegulationDisclosureFactValue = {
  items: [
    {
      regulationSection: "1.469-5T(e)(2)",
      itemName: "K-1 loss",
      description:
        "Pass-through item from Brazos Bend Storage Partners LP: ordinary business loss, Schedule K-1 (Form 1065), box 1, treated as nonpassive",
      formOrSchedule: "Sch E",
      lineNumber: "28",
      amountFieldId: "schedule-e.1.line.28_row_a_col_i_nonpassive_loss_allowed",
      explanation: STORAGE_EXPLANATION,
    },
  ],
  passThroughEntity: {
    name: "Brazos Bend Storage Partners LP",
    address: "4100 Riverside Pkwy\nWaco, TX 76706",
    identifyingNumber: STORAGE_EIN,
    taxYearBegin: "2025-01-01",
    taxYearEnd: "2025-12-31",
    serviceCenter: "e-file",
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SELANDE_USER_ID, taxYear: SELANDE_TAX_YEAR, suffix, value });

export const selandeFacts: TaxFactRow[] = [
  idFact("name.first", SELANDE.firstName),
  idFact("name.last", SELANDE.lastName),
  idFact("ssn", SELANDE.ssn),
  idFact("dob", "06/14/1986"),
  idFact("address.street", SELANDE.street),
  idFact("address.city", SELANDE.city),
  idFact("address.state", SELANDE.state),
  idFact("address.zip", SELANDE.zip),
  idFact("occupation", "Data consultant"),
  idFact("phone", "817-555-0142"),
  fact(
    "self_employment",
    makeBusinessFactKey("varrowmere-data"),
    business,
    `${VERBAL}: the business's books.`,
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(STORAGE_ID),
    storageK1,
    "Schedule K-1 (Form 1065) from Brazos Bend Storage Partners LP, as printed.",
  ),
  fact("k1", makeK1HoldingFactKey(STORAGE_ID), holding, VERBAL),
  fact(
    "other",
    makeRegulationDisclosureFactKey("own-items"),
    ownItems,
    `${VERBAL}: the two positions contrary to regulations on her own items.`,
  ),
  fact(
    "other",
    makeRegulationDisclosureFactKey("brazos-bend-storage"),
    partnershipItems,
    `${VERBAL}: the position on the partnership loss, and the partnership's details from its K-1.`,
  ),
];
