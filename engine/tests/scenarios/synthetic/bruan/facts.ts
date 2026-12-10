/*
 * A made-up taxpayer (README.md): every name and amount is invented. Bruan
 * files his own return with one W-2. The return also carries his answers about
 * Halvren Optics KG, a made-up German partnership to which he contributed
 * property under the gain deferral method of section 721(c), a short statement
 * of its books, his Schedule G answers about the sixteen properties, his
 * Schedule O answers about the three he contributed in 2025, and his
 * Schedule H answers about their events, so that his Schedule H (Form 8865)
 * prints with every row filled. The gains of Schedule H Part I and Part V
 * reach his Form 1040 through six Form 4797 sales (sales.ts).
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
  type K1HoldingFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { halvrenEvents } from "./events.js";
import { bruanSales } from "./sales.js";
import { halvrenScheduleG } from "./scheduleG.js";
import { halvrenScheduleO } from "./scheduleO.js";

export const BRUAN_USER_ID = "bruan-integration";
export const BRUAN_TAX_YEAR = 2025;
export const HALVREN_SLUG = "halvren";

const CREATED_AT = "2026-11-29T00:00:00Z";
const HALVREN_K1_KEY = makeForeignPartnershipK1FactKey(HALVREN_SLUG);

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BRUAN_USER_ID,
  taxYear: BRUAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BRUAN = {
  firstName: "Bruan",
  lastName: "Vessant",
  ssn: "400-00-8873",
  street: "77 Juniper Ridge Court",
  city: "Reno",
  state: "NV",
  zip: "89511",
};

const address = { line1: BRUAN.street, city: BRUAN.city, state: BRUAN.state, zip: BRUAN.zip };

// Bruan's W-2 from an optics company (made up).
const bruanW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sierra Photonics Inc.",
  employerEin: "00-0008874",
  employerAddress: { line1: "5400 Mill Street", city: "Reno", state: "NV", zip: "89502" },
  employee: { firstName: BRUAN.firstName, lastName: BRUAN.lastName, ssn: BRUAN.ssn, address },
  box1: 248000,
  box2: 47100,
  box3: 176100,
  box4: 10918.2,
  box5: 248000,
  // 1.45% of $248,000, plus 0.9% of the $48,000 above $200,000.
  box6: 4028,
};

/*
 * His answers about the partnership (made up). He owns 60% after his 2025
 * contribution; his brother Kaelen, a nonresident alien, owns 40%. The
 * partnership is a section 721(c) partnership, he applies the gain deferral
 * method to property contributed in 2023 and in 2025, and he reports as the
 * U.S. transferor (a Category 1 filer, who-must-file::b03).
 */
const halvren: ForeignPartnershipFactValue = {
  name: "Halvren Optics KG",
  address: "Carl-Zeiss-Ring 12, Jena, Thuringia, Germany",
  ein: "00-0008875",
  referenceId: "HALVREN2023",
  country: "Germany",
  dateOrganized: "02/14/2023",
  principalPlaceOfBusiness: "Jena, Germany",
  businessActivityCode: "333310",
  businessActivity: "Optical coatings",
  functionalCurrency: "EUR",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 60,
    controlledByTenPercentUsPersons: false,
    anotherCategory1Filer: false,
    section721cTransferor: true,
  },
  contribution: { percentAfter: 60, valueInDollars: 2400000, cashOnly: false },
  partnershipFiles: { form1042: false, form8804: false, form1065: false },
  section267ADisallowed: 0,
  section721cPartnership: true,
  gainDeferral: { contributionThisYear: true, methodAppliedThisYear: true },
  specialAllocations: false,
  forms8858: 0,
  classification: "Kommanditgesellschaft (a partnership)",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
  constructiveOwnership: [
    {
      name: "Kaelen Vessant",
      address: "Lobdergraben 9, Jena, Germany",
      foreignPerson: true,
      directPartner: true,
    },
  ],
  tenPercentPartners: [
    {
      name: "Kaelen Vessant",
      address: "Lobdergraben 9, Jena, Germany",
      foreignPerson: true,
    },
  ],
  foreignPartnersOf721c: [
    {
      name: "Kaelen Vessant",
      address: "Lobdergraben 9, Jena, Germany",
      relatedToTransferor: true,
      capitalPercent: 40,
      profitsPercent: 40,
    },
  ],
  otherForeignDirectPartner: false,
  // His own Schedule K-1 (Form 8865), below (irs-8865-inst-2025::sec::schedule-k-1::b01).
  k1Key: HALVREN_K1_KEY,
};

// A short statement of the partnership's books, in euros (Form 8865 needs it of a Category 1 filer).
const halvrenStatements: ForeignPartnershipStatementsFactValue = {
  incomeStatement: { "1a": 3600000, "2": 1450000, "9": 820000, "20": 210000 },
};

/*
 * His Schedule K-1 (Form 8865), with no amounts. Halvren files no Form 1065
 * (item H2), so the K-1 is the Form 8865 one
 * (irs-8865-inst-2025::sec::schedule-k-1::b01). The facts do not state his share: his interest changed four times
 * in 2025 (50% to 60% on January 10, then three sales of part of it, his
 * Schedule H Part IV), while his Schedule G states one 60% share for the year.
 * So the scenario invents no share, and no amount of the partnership reaches
 * his own forms (README.md).
 */
const halvrenK1: ForeignPartnershipK1FactValue = {
  form: "8865",
  entityName: "Halvren Optics KG",
  entityEin: "00-0008875",
  referenceId: "HALVREN2023",
  boxes: [],
};
const halvrenHolding: K1HoldingFactValue = { owner: "taxpayer" };

/*
 * Kaelen's Schedule K-1 (Form 8865). Halvren applies the gain deferral method
 * and files no Form 1065, so Bruan, the U.S. transferor, must obtain a K-1 for
 * his brother, a related foreign partner, and attach it to Form 8865
 * (irs-8865-inst-2025::sec::schedule-k-1::b03). Like Bruan's own, it has no
 * amounts: the facts state no share of either brother (README.md).
 */
const halvrenPartnerK1s: ForeignPartnershipPartnerK1sFactValue = {
  partners: [
    { name: "Kaelen Vessant", address: "Lobdergraben 9, Jena, Germany", k1: { boxes: [] } },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BRUAN_USER_ID, taxYear: BRUAN_TAX_YEAR, suffix, value });

export const bruanFacts: TaxFactRow[] = [
  idFact("name.first", BRUAN.firstName),
  idFact("name.last", BRUAN.lastName),
  idFact("ssn", BRUAN.ssn),
  idFact("dob", "05/19/1979"),
  idFact("address.street", BRUAN.street),
  idFact("address.city", BRUAN.city),
  idFact("address.state", BRUAN.state),
  idFact("address.zip", BRUAN.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "775-555-0142"),
  fact("wages", makeW2FactKey("sierra-photonics"), bruanW2, "W-2 from Sierra Photonics Inc."),
  fact(
    "foreign",
    makeForeignPartnershipFactKey(HALVREN_SLUG),
    halvren,
    "Stated by Bruan for Halvren Optics KG, 2025.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipStatementsKey(HALVREN_SLUG),
    halvrenStatements,
    "Stated by Bruan from Halvren Optics KG's 2025 books, in euros.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipScheduleGKey(HALVREN_SLUG),
    halvrenScheduleG,
    "Stated by Bruan from Halvren Optics KG's 2025 section 721(c) records.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipTransferKey(HALVREN_SLUG),
    halvrenScheduleO,
    "Stated by Bruan from his January 2025 contribution agreement with Halvren Optics KG.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipScheduleHKey(HALVREN_SLUG),
    halvrenEvents,
    "Stated by Bruan from Halvren Optics KG's 2025 section 721(c) records.",
  ),
  fact(
    "k1",
    HALVREN_K1_KEY,
    halvrenK1,
    "Schedule K-1 (Form 8865) that Bruan completes for his own interest; no share is stated.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipPartnerK1sKey(HALVREN_SLUG),
    halvrenPartnerK1s,
    "Schedule K-1 (Form 8865) that Bruan obtains for Kaelen Vessant; no share is stated.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(HALVREN_SLUG),
    halvrenHolding,
    "Verbal, 2026-11-29: Bruan's own interest.",
  ),
  ...bruanSales.map(({ key, value }) =>
    fact(
      "other",
      key,
      value,
      "Stated by Bruan from Halvren Optics KG's 2025 section 721(c) records and his own basis records.",
    ),
  ),
];
