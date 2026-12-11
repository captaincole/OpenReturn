/*
 * A made-up single filer in Texas (README.md): every name and amount is
 * invented. No input documents: the W-2 is the boxes as the form would print
 * them, and the rest are the answers he states.
 */

import {
  OTHER_INCOME_KEYS,
  SECTION_1231_KEYS,
  attachmentFactKey,
  makeBusinessPropertySaleFactKey,
  makeForeignCorporationTransferFactKey,
  makeGainRecognitionAgreementFactKey,
  makeW2FactKey,
  type BusinessPropertySaleFactValue,
  type ForeignCorporationTransferFactValue,
  type GainRecognitionAgreementFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const COULADIN_USER_ID = "couladin-synthetic";
export const COULADIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: COULADIN_USER_ID,
  taxYear: COULADIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const COULADIN = {
  firstName: "Couladin",
  lastName: "Varrowmere",
  ssn: "400-00-0926",
  street: "4810 Pecan Hollow Lane",
  city: "Austin",
  state: "TX",
  zip: "78731",
};

const address = {
  line1: COULADIN.street,
  city: COULADIN.city,
  state: COULADIN.state,
  zip: COULADIN.zip,
};

// His W-2 from a made-up Austin chip design firm.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Balcones Silicon Design Inc",
  employerEin: "00-0000926",
  employerAddress: { line1: "900 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: {
    firstName: COULADIN.firstName,
    lastName: COULADIN.lastName,
    ssn: COULADIN.ssn,
    address,
  },
  box1: 310000,
  box2: 68000,
  box3: 176100,
  box4: 10918.2,
  box5: 310000,
  box6: 5485,
};

const TRANSFEREE = "Brightwater Optik GmbH";
const TRANSFER_DATE = "2025-03-18";

/*
 * The made-up transfer: on March 18, 2025 Couladin gives cash, shares of an
 * English sensor company, two machines from his old optics workshop, a
 * spectrometer worth less than its basis, coating know-how and a trade name
 * to a German company, for 8% of its shares, in an exchange under section 351.
 */
const transfer: ForeignCorporationTransferFactValue = {
  owner: "taxpayer",
  transferee: {
    name: TRANSFEREE,
    referenceIdNumber: "BRIGHTWATER2025",
    address: "Hafenstrasse 12, 20457 Hamburg, Germany",
    countryCode: "GM",
    foreignLawCharacterization: "Corporation (GmbH)",
    controlledForeignCorporation: false,
    domesticCorporationIsUsShareholder: true,
  },
  cash: { transferDate: TRANSFER_DATE, amount: 150000 },
  property: [
    {
      kind: "stock_or_securities",
      transferDate: TRANSFER_DATE,
      description: "2,000 sh Halvenmark Ltd",
      fairMarketValue: 400000,
      basis: 90000,
      gainRecognized: 0,
      issuerDescription:
        "Halvenmark Sensors Ltd, an English maker of infrared sensors (common shares)",
    },
    {
      kind: "other",
      transferDate: TRANSFER_DATE,
      description: "Optical test bench",
      fairMarketValue: 85000,
      basis: 25000,
    },
    {
      kind: "other",
      transferDate: TRANSFER_DATE,
      description: "Precision lathe",
      fairMarketValue: 30000,
      basis: 18000,
    },
    {
      kind: "other",
      transferDate: TRANSFER_DATE,
      description: "Spectrometer",
      fairMarketValue: 20000,
      basis: 32000,
    },
  ],
  intangibles: [
    {
      transferDate: TRANSFER_DATE,
      description: "Lens coating know-how",
      usefulLifeYears: 25,
      armsLengthPrice: 500000,
      basis: 15000,
      incomeInclusion: 26000,
      armsLengthPriceExplanation: "discounted royalties of comparable coating licenses",
      incomeInclusionExplanation: "4% deemed royalty on $650,000 of 2025 sales after March 18",
    },
    {
      transferDate: TRANSFER_DATE,
      description: "Trade name Varrow Optics",
      indefiniteUsefulLife: true,
      armsLengthPrice: 120000,
      basis: 0,
      incomeInclusion: 6000,
      armsLengthPriceExplanation: "relief from royalty at 1% of projected sales",
      incomeInclusionExplanation: "1% deemed royalty on $600,000 of 2025 sales under the name",
    },
  ],
  foreignBranchAssetsTransferred: false,
  twentyYearInclusion: {
    chosen: true,
    incomeBeyondTwentyYears: 180000,
    rateExplanation:
      "know-how and trade name; the deemed royalty rates rise to take in years 21 on",
    estimateExplanation: "sales after year 20 from the company's plan, at the same royalty rates",
  },
  platformContribution: false,
  interestBeforePercent: 0,
  interestAfterPercent: 8,
  nonrecognitionTransaction: "Section 351",
  gainUnderSection904f3: false,
  gainUnderSection904f5F: false,
  exchangeGainUnderSection987: false,
  entityClassificationChange: false,
  transferDescription:
    "contribution of cash, shares, equipment and intangibles to Brightwater for its shares",
  considerationDescription:
    "80,000 ordinary shares of Brightwater (8%), fair market value $1,305,000",
};

/* The gain recognition agreement that keeps the Halvenmark share gain deferred (Form 8838). */
const agreement: GainRecognitionAgreementFactValue = {
  owner: "taxpayer",
  transferDate: TRANSFER_DATE,
  propertyDescription:
    "2,000 common shares of Halvenmark Sensors Ltd, an English company, exchanged for shares of the transferee in an exchange under section 351.",
  transfereeName: TRANSFEREE,
};

/* The two machines given to Brightwater: Form 4797, the gain section 367(a)(1) recognizes. */
const benchSale: BusinessPropertySaleFactValue = {
  description: "Optical test bench",
  kind: "section_1245",
  dateAcquired: "2018-05-10",
  dateSold: TRANSFER_DATE,
  grossSalesPrice: 85000,
  costOrOtherBasis: 100000,
  depreciationAllowed: 75000,
};

const latheSale: BusinessPropertySaleFactValue = {
  description: "Precision lathe",
  kind: "section_1245",
  dateAcquired: "2020-09-01",
  dateSold: TRANSFER_DATE,
  grossSalesPrice: 30000,
  costOrOtherBasis: 40000,
  depreciationAllowed: 22000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: COULADIN_USER_ID, taxYear: COULADIN_TAX_YEAR, suffix, value });

export const couladinFacts: TaxFactRow[] = [
  idFact("name.first", COULADIN.firstName),
  idFact("name.last", COULADIN.lastName),
  idFact("ssn", COULADIN.ssn),
  idFact("dob", "08/21/1976"),
  idFact("address.street", COULADIN.street),
  idFact("address.city", COULADIN.city),
  idFact("address.state", COULADIN.state),
  idFact("address.zip", COULADIN.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "512-555-0926"),
  fact("wages", makeW2FactKey("balcones"), w2, "W-2 from Balcones Silicon Design Inc."),
  fact(
    "foreign",
    makeForeignCorporationTransferFactKey("brightwater"),
    transfer,
    `${VERBAL}: the contribution agreement with Brightwater Optik GmbH and its valuation report.`,
  ),
  fact(
    "foreign",
    makeGainRecognitionAgreementFactKey("brightwater-halvenmark"),
    agreement,
    `${VERBAL}: he enters a gain recognition agreement for the Halvenmark shares.`,
  ),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("test-bench"),
    benchSale,
    `${VERBAL}: his old workshop's depreciation records; the bench went to Brightwater.`,
  ),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("lathe"),
    latheSale,
    `${VERBAL}: his old workshop's depreciation records; the lathe went to Brightwater.`,
  ),
  fact(
    "other",
    SECTION_1231_KEYS.nonrecapturedLosses,
    0,
    `${VERBAL}: no net section 1231 loss in 2020 to 2024.`,
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.otherItems,
    [{ description: "Section 367(d) deemed payments, Brightwater Optik GmbH", amount: 32000 }],
    `${VERBAL}: Form 926 Section C column (f), the 2025 inclusions for the know-how and trade name.`,
  ),
  /*
   * Line 14c is "Yes", so the return includes his statement "Application of
   * the 20-year Inclusion Period to Section 367(d) Transfer"
   * (federal/926/requiredAttachments.ts). The fact names the stored document.
   */
  fact(
    "foreign",
    attachmentFactKey("926.twenty-year-inclusion-statement", "brightwater"),
    { documentId: "couladin-20-year-inclusion-statement" },
    "Uploaded: his 20-year inclusion period statement for the Brightwater transfer.",
  ),
];
