/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the foreign corporation she owns, from its
 * books and her own PTEP accounts (Form 5471 has no input document of its own).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  HARROWGATE_BALANCE_SHEET,
  HARROWGATE_INCOME_STATEMENT,
  HARROWGATE_OTHER_INFORMATION,
  HARROWGATE_SCHEDULE_A_SHARES,
  HARROWGATE_SCHEDULE_P,
  HARROWGATE_SHAREHOLDER_INCOME,
  HARROWGATE_TESTED_INCOME,
} from "./corporation.js";

export const BREANE_USER_ID = "breane-integration";
export const BREANE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BREANE_USER_ID,
  taxYear: BREANE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BREANE = {
  firstName: "Breane",
  lastName: "Callowmere",
  ssn: "400-00-5476",
  street: "4410 Larkspur Lane NE",
  city: "Bellevue",
  state: "WA",
  zip: "98004",
};

const address = { line1: BREANE.street, city: BREANE.city, state: BREANE.state, zip: BREANE.zip };

// Her W-2 from a Bellevue software company (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cedarline Analytics Inc",
  employerEin: "00-0005476",
  employerAddress: { line1: "700 Bellevue Way NE", city: "Bellevue", state: "WA", zip: "98004" },
  employee: { firstName: BREANE.firstName, lastName: BREANE.lastName, ssn: BREANE.ssn, address },
  box1: 88000,
  box2: 11200,
  box3: 88000,
  box4: 5456,
  box5: 88000,
  box6: 1276,
};

const shareholderEntry = `${BREANE.firstName} ${BREANE.lastName}, ${BREANE.street}, ${BREANE.city}, ${BREANE.state} ${BREANE.zip}, ${BREANE.ssn}`;
const shares = [
  { description: "Ordinary shares, GBP 1", sharesBeginning: 50000, sharesEnd: 50000 },
];

/*
 * Harrowgate Timber Products Ltd (made up): an English company she has owned
 * in full since 2014. She is its sole shareholder (Categories 4 and 5a), so
 * she completes all six pages and a Schedule P.
 */
const harrowgate: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 100,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Harrowgate Timber Products Ltd",
  address: "22 Mill Lane, Harrogate HG1 2AB, United Kingdom",
  referenceId: "HARROW2014",
  country: "United Kingdom",
  incorporationDate: "2009-03-17",
  principalPlaceOfBusiness: "United Kingdom",
  businessActivityCode: "423300",
  businessActivity: "Lumber and construction materials wholesaler",
  functionalCurrency: "GBP",
  booksCustodian: "Harrowgate Timber Products Ltd, 22 Mill Lane, Harrogate, United Kingdom",
  stockClasses: shares,
  usShareholders: [
    { nameAddressAndId: shareholderEntry, holdings: shares, subpartFPercentage: 100 },
  ],
  directShareholders: [{ nameAddressAndId: shareholderEntry, holdings: shares }],
  incomeStatement: HARROWGATE_INCOME_STATEMENT,
  balanceSheet: HARROWGATE_BALANCE_SHEET,
  otherInformation: HARROWGATE_OTHER_INFORMATION,
  shareholderIncome: HARROWGATE_SHAREHOLDER_INCOME,
};

const SLUG = "harrowgate-timber";

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BREANE_USER_ID, taxYear: BREANE_TAX_YEAR, suffix, value });

export const breaneFacts: TaxFactRow[] = [
  idFact("name.first", BREANE.firstName),
  idFact("name.last", BREANE.lastName),
  idFact("ssn", BREANE.ssn),
  idFact("dob", "02/08/1979"),
  idFact("address.street", BREANE.street),
  idFact("address.city", BREANE.city),
  idFact("address.state", BREANE.state),
  idFact("address.zip", BREANE.zip),
  idFact("occupation", "Data engineer"),
  idFact("phone", "425-555-0193"),
  fact("wages", makeW2FactKey("cedarline-analytics"), w2, "W-2 from Cedarline Analytics."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(SLUG),
    harrowgate,
    "Stated by Breane from Harrowgate Timber Products Ltd's 2025 accounts and her adviser's Worksheet A.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(SLUG),
    HARROWGATE_SCHEDULE_P,
    "Stated by Breane from her adviser's PTEP accounts for Harrowgate Timber Products Ltd.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    HARROWGATE_TESTED_INCOME,
    "Stated by Breane from Harrowgate Timber Products Ltd's 2025 accounts and her adviser's tested income computation.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(SLUG),
    HARROWGATE_SCHEDULE_A_SHARES,
    "Stated by Breane from her adviser's pro rata share computation for 2025.",
  ),
];
