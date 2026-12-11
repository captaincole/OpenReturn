/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the two foreign companies she owns, from
 * their books and her adviser's work (Form 5471, Schedule I-1 and Schedule A
 * (Form 8992) have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationForm8990FactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  ALL_NO_OTHER_INFORMATION,
  BRIGHTWATER_BALANCE_SHEET,
  BRIGHTWATER_INCOME_STATEMENT,
  BRIGHTWATER_SCHEDULE_A_SHARES,
  BRIGHTWATER_SHAREHOLDER_INCOME,
  BRIGHTWATER_TESTED_INCOME,
  KESTREL_BALANCE_SHEET,
  KESTREL_INCOME_STATEMENT,
  KESTREL_SCHEDULE_A_SHARES,
  KESTREL_SHAREHOLDER_INCOME,
  KESTREL_TESTED_INCOME,
} from "./corporations.js";

export const MOGHEDIEN_USER_ID = "moghedien-integration";
export const MOGHEDIEN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MOGHEDIEN_USER_ID,
  taxYear: MOGHEDIEN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MOGHEDIEN = {
  firstName: "Moghedien",
  lastName: "Ashgrove",
  ssn: "400-00-5472",
  street: "4417 Fremont Avenue North",
  city: "Seattle",
  state: "WA",
  zip: "98103",
};

const address = {
  line1: MOGHEDIEN.street,
  city: MOGHEDIEN.city,
  state: MOGHEDIEN.state,
  zip: MOGHEDIEN.zip,
};

const holder = `${MOGHEDIEN.firstName} ${MOGHEDIEN.lastName}, ${MOGHEDIEN.street}, ${MOGHEDIEN.city}, ${MOGHEDIEN.state} ${MOGHEDIEN.zip}, ${MOGHEDIEN.ssn}`;

// Her W-2 as an optical engineer at a Seattle firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Lakeshore Photonics Inc",
  employerEin: "00-0005472",
  employerAddress: {
    line1: "1200 Westlake Avenue North",
    city: "Seattle",
    state: "WA",
    zip: "98109",
  },
  employee: {
    firstName: MOGHEDIEN.firstName,
    lastName: MOGHEDIEN.lastName,
    ssn: MOGHEDIEN.ssn,
    address,
  },
  box1: 148000,
  box2: 24600,
  box3: 148000,
  box4: 9176,
  box5: 148000,
  box6: 2146,
};

/* The parts every sole owner states: categories 4 and 5a, all the stock, the 2025 calendar year. */
function soleOwner(shares: string, count: number) {
  const holding = [{ description: shares, sharesBeginning: count, sharesEnd: count }];
  return {
    owner: "taxpayer" as const,
    categories: ["4" as const, "5a" as const],
    votingStockPercentage: 100,
    periodBeginning: "2025-01-01",
    periodEnding: "2025-12-31",
    stockClasses: [{ description: shares, sharesBeginning: count, sharesEnd: count }],
    usShareholders: [{ nameAddressAndId: holder, holdings: holding, subpartFPercentage: 100 }],
    directShareholders: [{ nameAddressAndId: holder, holdings: holding }],
    otherInformation: ALL_NO_OTHER_INFORMATION,
  };
}

/* Kestrel Instruments Pte. Ltd. (made up): it files a U.S. return for its Tacoma rent, so it has an EIN. */
const kestrel: ForeignCorporationFactValue = {
  ...soleOwner("Ordinary shares, no par", 500000),
  name: "Kestrel Instruments Pte. Ltd.",
  address: "28 Ayer Rajah Crescent, #05-11, Singapore 139959",
  ein: "00-0054711",
  country: "Singapore",
  incorporationDate: "2021-03-08",
  principalPlaceOfBusiness: "Singapore",
  businessActivityCode: "423490",
  businessActivity: "Measuring and laboratory instrument wholesaler",
  functionalCurrency: "SGD",
  usIncomeTaxReturn: { taxableIncomeOrLoss: 61000, incomeTaxPaid: 12810 },
  booksCustodian: "Kestrel Instruments Pte. Ltd., 28 Ayer Rajah Crescent, Singapore",
  incomeStatement: KESTREL_INCOME_STATEMENT,
  balanceSheet: KESTREL_BALANCE_SHEET,
  shareholderIncome: KESTREL_SHAREHOLDER_INCOME,
};

/* Brightwater Lens Works Ltd (made up): no EIN, so a reference ID number. */
const brightwater: ForeignCorporationFactValue = {
  ...soleOwner("Ordinary shares, GBP 1 par", 300000),
  name: "Brightwater Lens Works Ltd",
  address: "Unit 7, Riverside Park, Bristol BS2 0QZ, United Kingdom",
  referenceId: "BRIGHTWATER2022",
  country: "United Kingdom",
  incorporationDate: "2022-09-19",
  principalPlaceOfBusiness: "United Kingdom",
  businessActivityCode: "333310",
  businessActivity: "Optical lens manufacturing",
  functionalCurrency: "GBP",
  booksCustodian: "Brightwater Lens Works Ltd, Unit 7, Riverside Park, Bristol, United Kingdom",
  incomeStatement: BRIGHTWATER_INCOME_STATEMENT,
  balanceSheet: BRIGHTWATER_BALANCE_SHEET,
  shareholderIncome: BRIGHTWATER_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MOGHEDIEN_USER_ID, taxYear: MOGHEDIEN_TAX_YEAR, suffix, value });

const KESTREL = "kestrel-instruments";
const BRIGHTWATER = "brightwater-lens-works";
const testedIncomeKey = (slug: string) =>
  makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_TESTED_INCOME_PART);

export const moghedienFacts: TaxFactRow[] = [
  idFact("name.first", MOGHEDIEN.firstName),
  idFact("name.last", MOGHEDIEN.lastName),
  idFact("ssn", MOGHEDIEN.ssn),
  idFact("dob", "02/27/1979"),
  idFact("address.street", MOGHEDIEN.street),
  idFact("address.city", MOGHEDIEN.city),
  idFact("address.state", MOGHEDIEN.state),
  idFact("address.zip", MOGHEDIEN.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "206-555-0172"),
  fact("wages", makeW2FactKey("lakeshore-photonics"), w2, "W-2 from Lakeshore Photonics."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(KESTREL),
    kestrel,
    "Stated by Moghedien from Kestrel Instruments' 2025 accounts and her adviser's Worksheet A.",
  ),
  // The CFC's own Form 8990 (law audit 8990-F4): a stand-alone CFC whose limit allows all of its interest.
  fact(
    "foreign",
    makeForeignCorporationForm8990FactKey(KESTREL),
    {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 64000, "6": 765000, "8": 64000, "11": 150000, "18": 18500, "23": 18500 },
    },
    "Stated by Moghedien from Kestrel Instruments's 2025 Form 8990, figured from its accounts, in Singapore dollars.",
  ),
  fact(
    "foreign",
    testedIncomeKey(KESTREL),
    KESTREL_TESTED_INCOME,
    "Stated by Moghedien from her adviser's 2025 Schedule I-1 workpapers for Kestrel Instruments.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey(BRIGHTWATER),
    brightwater,
    "Stated by Moghedien from Brightwater Lens Works' 2025 accounts.",
  ),
  fact(
    "foreign",
    testedIncomeKey(BRIGHTWATER),
    BRIGHTWATER_TESTED_INCOME,
    "Stated by Moghedien from her adviser's 2025 Schedule I-1 workpapers for Brightwater Lens Works.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(KESTREL),
    KESTREL_SCHEDULE_A_SHARES,
    "Stated by Moghedien from her adviser's 2025 pro rata share computation for Kestrel Instruments.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(BRIGHTWATER),
    BRIGHTWATER_SCHEDULE_A_SHARES,
    "Stated by Moghedien from her adviser's 2025 pro rata share computation for Brightwater Lens Works.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(KESTREL),
    { categories: [{ code: "GEN" }] },
    "Stated by Moghedien: no PTEP distributions from Kestrel Instruments in 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(BRIGHTWATER),
    { categories: [{ code: "GEN" }] },
    "Stated by Moghedien: no PTEP distributions from Brightwater Lens Works in 2025.",
  ),
];
