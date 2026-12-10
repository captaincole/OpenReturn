/*
 * A made-up taxpayer (README.md): every name and amount is invented. Jheran
 * files his own return with one W-2. The return also carries his answers
 * about Tamarind Optics Partners LP, a made-up Singapore partnership that
 * keeps its books in U.S. dollars, to which he contributed section 721(c)
 * property under the gain deferral method, his Schedule G answers about the
 * four properties, his Schedule H answers about their events, and his own
 * Schedule K-1 (Form 8865), whose box 1 reaches his Schedule E.
 */

import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipK1FactKey,
  makeForeignPartnershipPartnerK1sKey,
  makeForeignPartnershipScheduleGKey,
  makeForeignPartnershipScheduleHKey,
  makeForeignPartnershipStatementsKey,
  makeForeignPartnershipTransferKey,
  makeK1HoldingFactKey,
  makeW2FactKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipK1FactValue,
  type ForeignPartnershipPartnerK1sFactValue,
  type ForeignPartnershipStatementsFactValue,
  type ForeignPartnershipTransferFactValue,
  type K1HoldingFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { tamarindEvents } from "./events.js";
import { tamarindScheduleG } from "./schedule.js";

export const JHERAN_USER_ID = "jheran-integration";
export const JHERAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const TAMARIND_K1_KEY = makeForeignPartnershipK1FactKey("tamarind");

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JHERAN_USER_ID,
  taxYear: JHERAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const JHERAN = {
  firstName: "Jheran",
  lastName: "Balisande",
  ssn: "400-00-8872",
  street: "618 Live Oak Bend",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = { line1: JHERAN.street, city: JHERAN.city, state: JHERAN.state, zip: JHERAN.zip };

// Jheran's W-2 from his own instruments company (made up).
const jheranW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Balisande Instruments Inc.",
  employerEin: "00-0008872",
  employerAddress: {
    line1: "4100 Industrial Oaks Blvd",
    city: "Austin",
    state: "TX",
    zip: "78744",
  },
  employee: { firstName: JHERAN.firstName, lastName: JHERAN.lastName, ssn: JHERAN.ssn, address },
  box1: 192000,
  box2: 36000,
  box3: 176100,
  box4: 10918.2,
  box5: 192000,
  box6: 2784,
};

/*
 * His answers about the partnership (made up). He owns 70%; his mother, a
 * nonresident alien, owns 25%; his brother, a U.S. citizen, owns 5%. He is
 * the U.S. transferor of the section 721(c) property, so he is a Category 1
 * filer (irs-8865-inst-2025::sec::who-must-file::b03).
 */
const tamarind: ForeignPartnershipFactValue = {
  name: "Tamarind Optics Partners LP",
  address: "80 Robinson Road, Singapore 068898, Singapore",
  referenceId: "TAMARIND2023",
  country: "Singapore",
  dateOrganized: "02/14/2023",
  principalPlaceOfBusiness: "Singapore",
  businessActivityCode: "333310",
  businessActivity: "Optical instruments",
  functionalCurrency: "USD",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 70,
    controlledByTenPercentUsPersons: false,
    anotherCategory1Filer: false,
    section721cTransferor: true,
  },
  contribution: { percentAfter: 70, valueInDollars: 2100000, cashOnly: false },
  partnershipFiles: { form1042: false, form8804: true, form1065: false },
  section267ADisallowed: 0,
  section721cPartnership: true,
  gainDeferral: { contributionThisYear: true, methodAppliedThisYear: true },
  specialAllocations: false,
  forms8858: 0,
  classification: "Limited partnership",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
  foreignPartnersOf721c: [
    {
      name: "Ilsabet Balisande",
      address: "12 Holland Grove Road, Singapore 278790, Singapore",
      relatedToTransferor: true,
      capitalPercent: 25,
      profitsPercent: 25,
    },
  ],
  otherForeignDirectPartner: false,
  // His own Schedule K-1 (Form 8865), below (irs-8865-inst-2025::sec::schedule-k-1::b01).
  k1Key: TAMARIND_K1_KEY,
};

// The partnership's 2025 statements, in U.S. dollars (made up, small).
const tamarindStatements: ForeignPartnershipStatementsFactValue = {
  incomeStatement: { "1a": 1850000, "2": 940000, "9": 310000, "16a": 271231 },
  balanceSheet: { end: { "1": 420000, "21": 420000 } },
  interestAllocation: { end: { "2b": 420000 } },
  netIncomePerBooks: 328769,
};

/*
 * His Schedule O answers: the two properties he contributed on January 6,
 * 2025, lines 2 and 4 of his Schedule G ($2,100,000, his Form 8865
 * contribution). Section 721(c) property under the gain deferral method: the
 * remedial method, and no gain recognized.
 */
const UNDER_GAIN_DEFERRAL = {
  transferDate: "2025-01-06",
  section704cMethod: "remedial",
  section721cProperty: true,
  usedPredominantlyAbroad: false,
} as const;

const tamarindScheduleO: ForeignPartnershipTransferFactValue = {
  transfers: [
    {
      ...UNDER_GAIN_DEFERRAL,
      kind: "intangible_other",
      description: "U.S. trademark registrations",
      generalDescription: "U.S. trademark registrations for the Balisande optics line",
      fairMarketValue: 1500000,
      basis: 300000,
      recoveryPeriod: "15 years",
    },
    {
      ...UNDER_GAIN_DEFERRAL,
      kind: "tangible_business_property",
      description: "Land, 2200 Commerce Street, Dallas",
      generalDescription: "Land under the warehouse at 2200 Commerce Street, Dallas, Texas",
      fairMarketValue: 600000,
      basis: 250000,
    },
  ],
  // 60% before the contribution; 70% after, as on his Form 8865.
  interestsBefore: { capital: 60 },
  interestsAfter: { capital: 70 },
  platformContribution: false,
  investmentCompanyPartnership: false,
  deMinimisException: false,
};

/*
 * His Schedule K-1 (Form 8865). Tamarind files no Form 1065 (item H2), so the
 * K-1 is the Form 8865 one; its boxes are the Form 1065 K-1's
 * (irs-8865-inst-2025::sec::item-a2::b02). Box 1 is his
 * share of Schedule B line 22, $328,769, prorated by day: 60% for the 5 days
 * before his January 6 contribution and 70% for the other 360 (229,688), plus
 * the remedial income allocated to him on Schedule G, Part II, column (c)
 * ($85,462), which "Part III, line 1, would include"
 * (irs-8865-inst-2025::sec::item-a2::b01). The partnership has no other
 * Schedule K item. He is a limited partner, so box 14 is blank. The
 * partnership has no EIN: item A2 holds its reference ID. Item E: his shares
 * went from 60% to 70% with his January 6 contribution (Schedule O).
 */
const tamarindK1: ForeignPartnershipK1FactValue = {
  form: "8865",
  entityName: "Tamarind Optics Partners LP",
  entityEin: "",
  referenceId: "TAMARIND2023",
  sharesAtStart: { profit: 60, loss: 60, capital: 60 },
  profitPercent: 70,
  lossPercent: 70,
  capitalPercent: 70,
  boxes: [{ box: "1", amount: 315150 }],
};

/*
 * Ilsabet's Schedule K-1 (Form 8865). Tamarind applies the gain deferral
 * method and files no Form 1065, so Jheran, the U.S. transferor, must obtain a
 * K-1 for her, a related foreign partner, and attach it to Form 8865
 * (irs-8865-inst-2025::sec::schedule-k-1::b03). It has no amounts on purpose:
 * her box 1 holds the remedial deductions that match his $85,462 of remedial
 * income, and Schedule G gives the remedial items of the U.S. transferor only,
 * so the scenario invents no share for her (README.md).
 */
const tamarindPartnerK1s: ForeignPartnershipPartnerK1sFactValue = {
  partners: [
    {
      name: "Ilsabet Balisande",
      address: "12 Holland Grove Road, Singapore 278790, Singapore",
      k1: { boxes: [] },
    },
  ],
};

/* He works in the partnership's business more than 500 hours a year (material participation test 1). */
const tamarindHolding: K1HoldingFactValue = { owner: "taxpayer", materiallyParticipated: true };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JHERAN_USER_ID, taxYear: JHERAN_TAX_YEAR, suffix, value });

export const jheranFacts: TaxFactRow[] = [
  idFact("name.first", JHERAN.firstName),
  idFact("name.last", JHERAN.lastName),
  idFact("ssn", JHERAN.ssn),
  idFact("dob", "05/19/1979"),
  idFact("address.street", JHERAN.street),
  idFact("address.city", JHERAN.city),
  idFact("address.state", JHERAN.state),
  idFact("address.zip", JHERAN.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "512-555-0172"),
  fact(
    "wages",
    makeW2FactKey("balisande-instruments"),
    jheranW2,
    "W-2 from Balisande Instruments Inc.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipFactKey("tamarind"),
    tamarind,
    "Stated by Jheran for Tamarind Optics Partners LP, 2025.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipStatementsKey("tamarind"),
    tamarindStatements,
    "Stated by Jheran from Tamarind Optics Partners' 2025 financial statements.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipScheduleGKey("tamarind"),
    tamarindScheduleG,
    "Stated by Jheran from the partnership's 2025 section 721(c) statement.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipTransferKey("tamarind"),
    tamarindScheduleO,
    "Stated by Jheran from his January 2025 contribution agreement.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipScheduleHKey("tamarind"),
    tamarindEvents,
    "Stated by Jheran from the partnership's 2025 section 721(c) statement.",
  ),
  fact(
    "k1",
    TAMARIND_K1_KEY,
    tamarindK1,
    "Schedule K-1 (Form 8865) that Jheran completes for his own interest, from Tamarind's 2025 books.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipPartnerK1sKey("tamarind"),
    tamarindPartnerK1s,
    "Schedule K-1 (Form 8865) that Jheran obtains for Ilsabet Balisande; no share is stated.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey("tamarind"),
    tamarindHolding,
    "Verbal, 2026-11-29: Jheran works more than 500 hours a year in the partnership's business.",
  ),
];
