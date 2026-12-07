/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the W-2 fact holds the boxes as the form would print them,
 * and the gain recognition agreement is the couple's own answers.
 */

import {
  SPOUSE_KEYS,
  makeForeignCorporationTransferFactKey,
  makeGainRecognitionAgreementFactKey,
  makeW2FactKey,
  type ForeignCorporationTransferFactValue,
  type GainRecognitionAgreementFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const PAITAR_USER_ID = "paitar-synthetic";
export const PAITAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: PAITAR_USER_ID,
  taxYear: PAITAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const PAITAR = {
  firstName: "Paitar",
  lastName: "Corrimond",
  ssn: "400-00-8838",
  street: "2716 Alderwood Terrace",
  apt: "Unit 4B",
  city: "Seattle",
  state: "WA",
  zip: "98115",
};

export const LIRANNE = { firstName: "Liranne", lastName: "Corrimond", ssn: "400-00-8839" };

const address = { line1: PAITAR.street, city: PAITAR.city, state: PAITAR.state, zip: PAITAR.zip };

// Paitar's W-2 from a made-up Seattle software firm.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pugetline Software Inc",
  employerEin: "00-0008840",
  employerAddress: { line1: "1400 Westlake Avenue N", city: "Seattle", state: "WA", zip: "98109" },
  employee: { firstName: PAITAR.firstName, lastName: PAITAR.lastName, ssn: PAITAR.ssn, address },
  box1: 164000,
  box2: 21300,
  box3: 164000,
  box4: 10168,
  box5: 164000,
  box6: 2378,
};

/*
 * The made-up transfer: Paitar founded a lidar company and, in a share
 * exchange, gave all of his shares to a made-up English company for its
 * shares. He holds 18% of the English company after the exchange, so he
 * enters a five-year gain recognition agreement instead of recognizing the
 * gain (Regulations section 1.367(a)-3(b)).
 */
const agreement: GainRecognitionAgreementFactValue = {
  owner: "taxpayer",
  transferDate: "2025-03-14",
  propertyDescription:
    "4,000 shares of common stock of Cascadia Lidar Systems, Inc., a Delaware corporation (EIN 00-0008841), all of the shares he owned, exchanged for 2,250,000 ordinary shares of the transferee in an exchange under section 351.",
  transfereeName: "Harrowmere Sensing plc, a company organized in England and Wales",
  transfereeIdentifyingNumber: "EIN 98-0008838",
};

/* Form 926 reports the same section 351 stock transfer covered by the GRA (26 CFR 1.6038B-1(b)(2)(iv)). */
const transfer: ForeignCorporationTransferFactValue = {
  owner: "taxpayer",
  transferee: {
    name: agreement.transfereeName,
    identifyingNumber: "98-0008838",
    address: "14 Bishopsgate, London, United Kingdom",
    countryCode: "UK",
    foreignLawCharacterization: "Public limited company (plc)",
    controlledForeignCorporation: false,
    domesticCorporationIsUsShareholder: false,
  },
  property: [
    {
      kind: "stock_or_securities",
      transferDate: agreement.transferDate,
      description: "4,000 sh common stock, Cascadia Lidar Systems, Inc.",
      fairMarketValue: 500000,
      basis: 40000,
      gainRecognized: 0,
      issuerDescription:
        "Cascadia Lidar Systems, Inc., a Delaware maker of lidar sensors (common stock)",
    },
  ],
  foreignBranchAssetsTransferred: false,
  interestBeforePercent: 0,
  interestAfterPercent: 18,
  nonrecognitionTransaction: "Section 351",
  gainUnderSection904f3: false,
  gainUnderSection904f5F: false,
  exchangeGainUnderSection987: false,
  entityClassificationChange: false,
  transferDescription:
    "share exchange of 4,000 common shares of Cascadia Lidar Systems, Inc. under section 351",
  considerationDescription:
    "2,250,000 ordinary shares of Harrowmere Sensing plc (18%), fair market value $500,000",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: PAITAR_USER_ID, taxYear: PAITAR_TAX_YEAR, suffix, value });

export const paitarFacts: TaxFactRow[] = [
  idFact("name.first", PAITAR.firstName),
  idFact("name.last", PAITAR.lastName),
  idFact("ssn", PAITAR.ssn),
  idFact("dob", "06/02/1979"),
  idFact("address.street", PAITAR.street),
  idFact("address.apt", PAITAR.apt),
  idFact("address.city", PAITAR.city),
  idFact("address.state", PAITAR.state),
  idFact("address.zip", PAITAR.zip),
  idFact("occupation", "Software engineer"),
  idFact("phone", "206-555-0138"),
  fact("identity", SPOUSE_KEYS.firstName, LIRANNE.firstName, "Stated by Paitar."),
  fact("identity", SPOUSE_KEYS.lastName, LIRANNE.lastName, "Stated by Paitar."),
  fact("identity", SPOUSE_KEYS.ssn, LIRANNE.ssn, "Stated by Liranne."),
  fact("identity", SPOUSE_KEYS.dob, "10/19/1981", "Stated by Liranne."),
  fact("identity", SPOUSE_KEYS.occupation, "Architect", "Stated by Liranne."),
  fact("wages", makeW2FactKey("pugetline"), w2, "W-2 from Pugetline Software Inc."),
  fact(
    "foreign",
    makeGainRecognitionAgreementFactKey("harrowmere-2025"),
    agreement,
    `${VERBAL}: he enters a gain recognition agreement for the March 14, 2025 share exchange.`,
  ),
  fact(
    "foreign",
    makeForeignCorporationTransferFactKey("harrowmere-2025"),
    transfer,
    `${VERBAL}: the share exchange agreement with Harrowmere Sensing plc for Form 926.`,
  ),
];
