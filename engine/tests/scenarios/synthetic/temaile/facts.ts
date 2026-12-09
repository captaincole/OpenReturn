/*
 * A made-up taxpayer (README.md): every name and amount is invented. Temaile
 * files her own return with one W-2. The return also carries her answers
 * about Aldenmoor Optik GmbH & Co. KG, a made-up German partnership she
 * contributed property to in 2025, so that her Schedule O (Form 8865) prints
 * with nearly every line filled. One amount of Schedule O reaches her own
 * forms: the section 904(f)(3) gain on the grinder, through its Form 4797 sale.
 */

import {
  NO_BUSINESS,
  makeBusinessPropertySaleFactKey,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipTransferKey,
  makeW2FactKey,
  type BusinessPropertySaleFactValue,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipTransferFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TEMAILE_USER_ID = "temaile-integration";
export const TEMAILE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TEMAILE_USER_ID,
  taxYear: TEMAILE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TEMAILE = {
  firstName: "Temaile",
  lastName: "Corvanne",
  ssn: "400-00-8873",
  street: "2716 Ridgeback Trail",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = {
  line1: TEMAILE.street,
  city: TEMAILE.city,
  state: TEMAILE.state,
  zip: TEMAILE.zip,
};

// Temaile's W-2 from a made-up optics maker.
const temaileW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Lumenfield Optics Inc.",
  employerEin: "00-0008870",
  employerAddress: { line1: "4100 Tech Ridge Blvd", city: "Austin", state: "TX", zip: "78753" },
  employee: { firstName: TEMAILE.firstName, lastName: TEMAILE.lastName, ssn: TEMAILE.ssn, address },
  box1: 168000,
  box2: 27900,
  box3: 168000,
  box4: 10416,
  box5: 168000,
  box6: 2436,
};

/*
 * Her answers about the partnership (made up). She owned 15% and, after her
 * contribution in March 2025, 25%. No U.S. person controls it, so she is a
 * Category 3 filer only. The partnership also sold two machines she had
 * contributed in earlier years.
 */
const aldenmoor: ForeignPartnershipFactValue = {
  name: "Aldenmoor Optik GmbH & Co. KG",
  address: "Industriestrasse 12, Jena, Thuringia, Germany",
  ein: "00-0008871",
  referenceId: "ALDENMOOR2018",
  country: "Germany",
  dateOrganized: "05/14/2018",
  principalPlaceOfBusiness: "Jena, Germany",
  businessActivityCode: "333310",
  businessActivity: "Optical instrument manufacturing",
  functionalCurrency: "EUR",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 30,
    controlledByTenPercentUsPersons: false,
    anotherCategory1Filer: false,
  },
  contribution: { percentAfter: 25, valueInDollars: 612000, cashOnly: false },
  disposedOfContributedProperty: true,
  section6046AEvent: { byContribution: true },
  partnershipFiles: { form1042: false, form8804: false, form1065: false },
  section267ADisallowed: 0,
  section721cPartnership: false,
  specialAllocations: true,
  forms8858: 0,
  classification: "Kommanditgesellschaft (a limited partnership)",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
  tenPercentPartners: [
    {
      name: "Brannoc Wexley",
      address: "880 Lakeshore Drive, Chicago, IL 60611",
      identificationNumber: "400-00-8872",
      foreignPerson: false,
    },
  ],
};

/*
 * The section 904(f)(3) gain on the grinder (README.md). Contributing it is a
 * disposition, and section 904(f)(3) deems $40,000 of its $85,000 built-in
 * gain recognized, "the same characterization it would have had if the
 * taxpayer had sold or exchanged the property" (usc-26-2025::sec::s904::f-3-B).
 * A sale of equipment used in a business is a Form 4797 sale; its
 * depreciation ($90,000) covers the whole gain, so all of it is section 1245
 * recapture, ordinary income. Line 20 is the adjusted basis plus the gain
 * deemed recognized, so the form reports the $40,000 and no more. No
 * Schedule C business on this return used the grinder in 2025: a local
 * manager ran the branch, and she did not work in it.
 */
const GRINDER_SALE_KEY = makeBusinessPropertySaleFactKey("cnc-grinder");

const grinderSale: BusinessPropertySaleFactValue = {
  description: "CNC lens grinder (section 904(f)(3))",
  kind: "section_1245",
  dateAcquired: "2021-04-12",
  dateSold: "2025-03-28",
  grossSalesPrice: 135000,
  costOrOtherBasis: 185000,
  depreciationAllowed: 90000,
  businessId: NO_BUSINESS,
};

/*
 * Schedule O (made up). Part I amounts are U.S. dollars on the date of the
 * transfer; Part II amounts are the partnership's, in euros.
 */
const scheduleO: ForeignPartnershipTransferFactValue = {
  transfers: [
    { kind: "cash", transferDate: "2025-03-14", fairMarketValue: 50000 },
    { kind: "cash", transferDate: "2025-03-28", fairMarketValue: 25000 },
    {
      kind: "stock_and_securities",
      transferDate: "2025-03-28",
      description: "Brightwater common",
      generalDescription: "2,000 shares of Brightwater Lens Co. common stock",
      fairMarketValue: 140000,
      basis: 62000,
      section704cMethod: "traditional",
      usedPredominantlyAbroad: false,
    },
    {
      kind: "stock_and_securities",
      transferDate: "2025-03-28",
      description: "Kestrel note",
      fairMarketValue: 30000,
      basis: 30000,
    },
    {
      kind: "inventory",
      transferDate: "2025-03-28",
      description: "Lens blanks",
      fairMarketValue: 48000,
      basis: 52000,
    },
    {
      kind: "inventory",
      transferDate: "2025-03-21",
      description: "Coatings",
      fairMarketValue: 9500,
      basis: 9500,
    },
    {
      kind: "tangible_business_property",
      transferDate: "2025-03-28",
      description: "CNC grinder",
      generalDescription: "CNC lens grinder used in her branch in Jena since 2021",
      fairMarketValue: 180000,
      basis: 95000,
      recoveryPeriod: "7 years",
      section704cMethod: "remedial",
      usedPredominantlyAbroad: true,
      reportedOnSaleKey: GRINDER_SALE_KEY,
    },
    {
      kind: "tangible_business_property",
      transferDate: "2025-03-28",
      description: "Test bench",
      fairMarketValue: 12000,
      basis: 15000,
      recoveryPeriod: "7 years",
    },
    {
      kind: "intangible_197f9",
      transferDate: "2025-03-28",
      description: "Customer list",
      generalDescription: "customer list of her branch, built before 1993",
      fairMarketValue: 60000,
      basis: 0,
      section704cMethod: "traditional_curative",
      usedPredominantlyAbroad: false,
    },
    {
      kind: "intangible_other",
      transferDate: "2025-03-28",
      description: "Coating patent",
      generalDescription: "patent on an anti-glare lens coating",
      fairMarketValue: 45000,
      basis: 8000,
      recoveryPeriod: "15 years",
      section704cMethod: "traditional",
      usedPredominantlyAbroad: false,
    },
    {
      kind: "other",
      transferDate: "2025-03-28",
      description: "Lease deposit",
      fairMarketValue: 12500,
      basis: 12500,
    },
  ],
  interestsBefore: { capital: 15 },
  interestsAfter: { capital: 25, profits: 30 },
  platformContribution: false,
  investmentCompanyPartnership: false,
  foreignLossBalance: 40000,
  dispositions: [
    {
      propertyDescription: "Surface profiler",
      originalTransferDate: "2022-06-01",
      dispositionDate: "2025-09-15",
      manner: "Sale",
      partnershipGain: 26580,
      partnershipRecapture: 17720,
      gainAllocated: 26580,
      recaptureAllocated: 17720,
    },
    {
      propertyDescription: "Warehouse racking",
      originalTransferDate: "2021-11-10",
      dispositionDate: "2025-05-02",
      manner: "Exchange",
      partnershipGain: 8860,
      partnershipRecapture: 4430,
      gainAllocated: 6202,
      recaptureAllocated: 4430,
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TEMAILE_USER_ID, taxYear: TEMAILE_TAX_YEAR, suffix, value });

export const temaileFacts: TaxFactRow[] = [
  idFact("name.first", TEMAILE.firstName),
  idFact("name.last", TEMAILE.lastName),
  idFact("ssn", TEMAILE.ssn),
  idFact("dob", "02/11/1979"),
  idFact("address.street", TEMAILE.street),
  idFact("address.city", TEMAILE.city),
  idFact("address.state", TEMAILE.state),
  idFact("address.zip", TEMAILE.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "512-555-0143"),
  fact("wages", makeW2FactKey("lumenfield"), temaileW2, "W-2 from Lumenfield Optics Inc."),
  fact(
    "foreign",
    makeForeignPartnershipFactKey("aldenmoor"),
    aldenmoor,
    "Stated by Temaile for Aldenmoor Optik GmbH & Co. KG, 2025.",
  ),
  fact(
    "foreign",
    makeForeignPartnershipTransferKey("aldenmoor"),
    scheduleO,
    "Stated by Temaile from her contribution records and the partnership's 2025 statement of dispositions.",
  ),
  fact(
    "other",
    GRINDER_SALE_KEY,
    grinderSale,
    "Stated by Temaile from her branch's depreciation records and her overall foreign loss account.",
  ),
];
