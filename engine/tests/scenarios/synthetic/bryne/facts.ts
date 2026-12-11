/*
 * A made-up taxpayer (README.md): every name and amount is invented. Bryne
 * files his own return with one W-2. The return also carries his answers about
 * Montebrisa Vineyards S.a.s., a made-up Italian partnership he controls, and
 * the partnership's own statements in euros, so that his Form 8865 prints with
 * nearly every line filled, and his Schedule G answers about the property he
 * contributed under the gain deferral method. No amount of the partnership reaches his own forms.
 */

import {
  attachmentFactKey,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipScheduleGKey,
  makeForeignPartnershipSchedulePKey,
  makeForeignPartnershipStatementsKey,
  makeForeignPartnershipTransferKey,
  makeK1HoldingFactKey,
  makePartnershipCapitalGainsFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipSchedulePFactValue,
  type ForeignPartnershipStatementsFactValue,
  type ForeignPartnershipTransferFactValue,
  type K1HoldingFactValue,
  type PartnershipCapitalGainsFactValue,
  type PartnershipK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { montebrisaScheduleG } from "./scheduleG.js";
import { montebrisaStatements } from "./statements.js";

export const BRYNE_USER_ID = "bryne-integration";
export const BRYNE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const MONTEBRISA_K1_KEY = makePartnershipK1FactKey("montebrisa");

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BRYNE_USER_ID,
  taxYear: BRYNE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BRYNE = {
  firstName: "Bryne",
  lastName: "Castellane",
  ssn: "400-00-8865",
  street: "4180 Desert Willow Lane",
  city: "Las Vegas",
  state: "NV",
  zip: "89120",
};

const address = { line1: BRYNE.street, city: BRYNE.city, state: BRYNE.state, zip: BRYNE.zip };

// Bryne's W-2 from his own import company (made up).
const bryneW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Castellane Imports Inc.",
  employerEin: "00-0008864",
  employerAddress: { line1: "900 Industrial Road", city: "Las Vegas", state: "NV", zip: "89102" },
  employee: { firstName: BRYNE.firstName, lastName: BRYNE.lastName, ssn: BRYNE.ssn, address },
  box1: 185000,
  box2: 32400,
  box3: 176100,
  box4: 10918.2,
  box5: 185000,
  box6: 2682.5,
};

/*
 * His answers about the partnership (made up). He owns 60% directly; his
 * brother, a nonresident alien who owns 20%, adds 20% by family attribution
 * (irs-8865-inst-2025::sec::when-and-where-to-file::b05), so 80%. Two U.S.
 * partners own 10% each. In 2025 he contributed a building with a built-in
 * gain under the gain deferral method, and he bought 15% from a partner who left.
 */
const montebrisa: ForeignPartnershipFactValue = {
  name: "Montebrisa Vineyards S.a.s.",
  address: "Localita Poggio Alto 3, Montalcino, Siena, Italy",
  ein: "00-0008865",
  referenceId: "MONTEBRISA2019",
  country: "Italy",
  dateOrganized: "04/22/2019",
  principalPlaceOfBusiness: "Montalcino, Italy",
  businessActivityCode: "312130",
  businessActivity: "Winery",
  functionalCurrency: "EUR",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 80,
    controlledByTenPercentUsPersons: true,
    anotherCategory1Filer: false,
    section721cTransferor: true,
  },
  contribution: { percentAfter: 80, valueInDollars: 150000, cashOnly: false },
  section6046AEvent: { byContribution: false },
  liabilities: { nonrecourse: 84000, qualifiedNonrecourse: 351000, other: 178200 },
  usAgent: "Lowell Fairbanks, 1200 Fremont Street, Las Vegas, NV 89101, SSN 400-00-8866",
  partnershipFiles: {
    form1042: false,
    form8804: true,
    form1065: true,
    form1065ServiceCenter: "Ogden, UT",
  },
  foreignAgent: "Studio Commerciale Ventisette, Via Roma 27, Siena, Italy",
  booksCustodian:
    "Studio Commerciale Ventisette, Via Roma 27, Siena, Italy; books kept at the winery in Montalcino",
  section267ADisallowed: 3500,
  section721cPartnership: true,
  gainDeferral: { contributionThisYear: true, methodAppliedThisYear: true },
  specialAllocations: true,
  forms8858: 0,
  classification: "Societa in accomandita semplice (a partnership)",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
  constructiveOwnership: [
    {
      name: "Tavian Castellane",
      address: "Via dei Colli 14, Montalcino, Siena, Italy",
      foreignPerson: true,
      directPartner: true,
    },
  ],
  tenPercentPartners: [
    {
      name: "Ilse Marrowby",
      address: "77 Harbor View Drive, Sausalito, CA 94965",
      identificationNumber: "400-00-8867",
      foreignPerson: false,
    },
    {
      name: "Harrow Point Holdings LLC",
      address: "2400 Market Street, Wilmington, DE 19801",
      identificationNumber: "00-0008868",
      foreignPerson: false,
    },
  ],
  foreignPartnersOf721c: [
    {
      name: "Tavian Castellane",
      address: "Via dei Colli 14, Montalcino, Siena, Italy",
      relatedToTransferor: true,
      capitalPercent: 20,
      profitsPercent: 20,
    },
  ],
  otherForeignDirectPartner: false,
  affiliatedPartnerships: [
    {
      name: "Consorzio Vigneti Alti",
      address: "Via San Donato 8, Montepulciano, Siena, Italy",
      ordinaryIncome: 42000,
      foreignPartnership: true,
    },
    {
      name: "Napa Barrel Partners LLC",
      address: "1450 Silverado Trail, Napa, CA 94558",
      ein: "00-0008869",
      ordinaryIncome: -8000,
      foreignPartnership: false,
    },
  ],
  // His own Schedule K-1 (Form 8865), below (irs-8865-inst-2025::sec::schedule-k-1::b01).
  k1Key: MONTEBRISA_K1_KEY,
};

/*
 * His Schedule O answers: the building he contributed on March 3, 2025, line 2
 * of his Schedule G. Section 721(c) property under the gain deferral method:
 * the remedial method. The building was used in his business in Italy, so
 * section 904(f)(3) asks his overall foreign loss: he has none, and no gain is
 * recognized. His capital went from 40% to 45%; the purchase of 15% in
 * September (Schedule P) brought it to 60%.
 */
const montebrisaScheduleO: ForeignPartnershipTransferFactValue = {
  transfers: [
    {
      kind: "tangible_business_property",
      transferDate: "2025-03-03",
      description: "Wine cellar building, Montalcino",
      generalDescription: "Wine cellar building at Localita Poggio Alto 3, Montalcino, Italy",
      fairMarketValue: 150000,
      basis: 90000,
      recoveryPeriod: "30 years",
      section704cMethod: "remedial",
      section721cProperty: true,
      usedPredominantlyAbroad: true,
    },
  ],
  interestsBefore: { capital: 40 },
  interestsAfter: { capital: 45 },
  investmentCompanyPartnership: false,
  deMinimisException: false,
  foreignLossBalance: 0,
};

/*
 * His Schedule K-1 (Form 8865), recorded as a Form 1065 K-1 (its boxes are
 * the Form 1065 K-1's, irs-8865-inst-2025::sec::item-a2::b02), with no
 * amounts. The facts do not state his share: the partnership makes special
 * allocations (item H7), which the facts do not describe, and his direct
 * interest changed twice in 2025 (40% to 45% on March 3, 60% on September
 * 12). So the scenario invents no share, and no amount of the partnership
 * reaches his own forms (README.md).
 */
const montebrisaK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Montebrisa Vineyards S.a.s.",
  entityEin: "00-0008865",
  publiclyTraded: false,
  foreignPartnership: true,
  boxes: [],
};
/*
 * Montebrisa's own Schedule D (Form 1065) totals, required with Category 1
 * Form 8865 when Schedule K reports capital gains or losses (lines 8, 9a–9c;
 * 8865-F23): -1,320 EUR -> -$1,490 short-term; 12,800 EUR -> $14,447 long-term.
 */
const montebrisaCapitalGains: PartnershipCapitalGainsFactValue = {
  partnershipName: "Montebrisa Vineyards S.a.s.",
  ein: "00-0008865",
  disposedQofInvestment: false,
  shortTerm: {
    boxCOrI: { proceeds: 18510, cost: 20000 },
  },
  longTerm: {
    boxFOrL: { proceeds: 44447, cost: 30000 },
  },
};

const montebrisaHolding: K1HoldingFactValue = { owner: "taxpayer" };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BRYNE_USER_ID, taxYear: BRYNE_TAX_YEAR, suffix, value });

const statements: ForeignPartnershipStatementsFactValue = montebrisaStatements;

/*
 * His Schedule P (made up): the purchase of 15% from a partner who left, his
 * section 6046A event (irs-8865-inst-2025::sec::acquisitions-dispositions-and::b01).
 * He paid 255,000 euros; his basis is that price in dollars on the day. The
 * contribution of the building is reported under Category 3, so it is not a
 * Schedule P row (irs-8865-inst-2025::sec::exceptions-to-filing::b06).
 */
const scheduleP: ForeignPartnershipSchedulePFactValue = {
  acquisitions: [
    {
      from: { name: "Corrado Belvento", address: "Via del Castello 9, Montalcino, Siena, Italy" },
      date: "09/12/2025",
      fairMarketValue: 255000,
      currency: "EUR",
      basis: 298707,
      percentBefore: 45,
      percentAfter: 60,
    },
  ],
};

export const bryneFacts: TaxFactRow[] = [
  idFact("name.first", BRYNE.firstName),
  idFact("name.last", BRYNE.lastName),
  idFact("ssn", BRYNE.ssn),
  idFact("dob", "09/03/1976"),
  idFact("address.street", BRYNE.street),
  idFact("address.city", BRYNE.city),
  idFact("address.state", BRYNE.state),
  idFact("address.zip", BRYNE.zip),
  idFact("occupation", "Wine importer"),
  idFact("phone", "702-555-0186"),
  fact("wages", makeW2FactKey("castellane-imports"), bryneW2, "W-2 from Castellane Imports Inc."),
  fact(
    "foreign",
    makeForeignPartnershipFactKey("montebrisa"),
    montebrisa,
    "Stated by Bryne for Montebrisa Vineyards S.a.s., 2025.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipStatementsKey("montebrisa"),
    statements,
    "Stated by Bryne from Montebrisa Vineyards' 2025 financial statements, in euros.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipScheduleGKey("montebrisa"),
    montebrisaScheduleG,
    "Stated by Bryne from Montebrisa Vineyards' 2025 section 721(c) records.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipSchedulePKey("montebrisa"),
    scheduleP,
    "Stated by Bryne from his 2025 purchase agreement for the 15% interest.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipTransferKey("montebrisa"),
    montebrisaScheduleO,
    "Stated by Bryne from his March 2025 contribution agreement with Montebrisa Vineyards.",
  ),
  fact(
    "k1",
    MONTEBRISA_K1_KEY,
    montebrisaK1,
    "Schedule K-1 (Form 8865) that Bryne completes for his own interest; no share is stated.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey("montebrisa"),
    montebrisaHolding,
    "Verbal, 2026-11-29: Bryne's own interest.",
  ),
  fact(
    "other",
    makePartnershipCapitalGainsFactKey("montebrisa"),
    montebrisaCapitalGains,
    "Montebrisa Vineyards' 2025 capital gain/loss totals for Schedule D (Form 1065).",
  ),
  /*
   * Montebrisa has items of international tax relevance and files Form 1065,
   * so Bryne attaches its Schedules K-2 and K-3 (Form 1065) in place of Form
   * 8865's (federal/8865/requiredAttachments.ts). The fact names the stored copy.
   */
  fact(
    "foreign",
    attachmentFactKey("8865.form-1065-schedules-k2-k3", "montebrisa"),
    { documentId: "bryne-montebrisa-k2-k3" },
    "Uploaded: Montebrisa Vineyards' 2025 Schedules K-2 and K-3 (Form 1065).",
  ),
];
