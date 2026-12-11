/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers he states about the foreign corporation he owns, from its
 * books and his adviser's work (Form 5471 and its schedules have no input
 * document of their own).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationForm8990FactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationScheduleHFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  BRENNHOLZ_BALANCE_SHEET,
  BRENNHOLZ_EARNINGS_AND_PROFITS,
  BRENNHOLZ_INCOME_STATEMENT,
  BRENNHOLZ_OTHER_INFORMATION,
  BRENNHOLZ_SCHEDULE_A_SHARES,
  BRENNHOLZ_SHAREHOLDER_INCOME,
  BRENNHOLZ_TESTED_INCOME,
} from "./corporation.js";

export const ASMODEAN_USER_ID = "asmodean-integration";
export const ASMODEAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ASMODEAN_USER_ID,
  taxYear: ASMODEAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ASMODEAN = {
  firstName: "Asmodean",
  lastName: "Quillfeather",
  ssn: "400-00-5472",
  street: "77 Juniper Flat Road",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = {
  line1: ASMODEAN.street,
  city: ASMODEAN.city,
  state: ASMODEAN.state,
  zip: ASMODEAN.zip,
};

// His W-2 from a Reno design studio (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sagebrush Product Design Inc",
  employerEin: "00-0005472",
  employerAddress: { line1: "410 West Liberty Street", city: "Reno", state: "NV", zip: "89501" },
  employee: {
    firstName: ASMODEAN.firstName,
    lastName: ASMODEAN.lastName,
    ssn: ASMODEAN.ssn,
    address,
  },
  box1: 148000,
  box2: 24500,
  box3: 148000,
  box4: 9176,
  box5: 148000,
  box6: 2146,
};

const holder = `${ASMODEAN.firstName} ${ASMODEAN.lastName}, ${ASMODEAN.street}, ${ASMODEAN.city}, ${ASMODEAN.state} ${ASMODEAN.zip}, ${ASMODEAN.ssn}`;
const shares = [
  { description: "Geschäftsanteile, EUR 1", sharesBeginning: 50000, sharesEnd: 50000 },
];

/*
 * Brennholz Keramik GmbH (made up): a German ceramics maker he bought in full
 * in 2021. He is its sole shareholder (Categories 4 and 5a), so he completes
 * all six pages of Form 5471 and separate Schedule H.
 */
const brennholz: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 100,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Brennholz Keramik GmbH",
  address: "Töpferweg 12, 70565 Stuttgart, Germany",
  referenceId: "BRENNHOLZ2021",
  country: "Germany",
  incorporationDate: "2008-03-04",
  principalPlaceOfBusiness: "Germany",
  businessActivityCode: "327110",
  businessActivity: "Pottery, ceramics and plumbing fixture manufacturing",
  functionalCurrency: "EUR",
  booksCustodian: "Brennholz Keramik GmbH, Buchhaltung, Töpferweg 12, 70565 Stuttgart, Germany",
  stockClasses: shares,
  usShareholders: [{ nameAddressAndId: holder, holdings: shares, subpartFPercentage: 100 }],
  directShareholders: [{ nameAddressAndId: holder, holdings: shares }],
  incomeStatement: BRENNHOLZ_INCOME_STATEMENT,
  balanceSheet: BRENNHOLZ_BALANCE_SHEET,
  otherInformation: BRENNHOLZ_OTHER_INFORMATION,
  shareholderIncome: BRENNHOLZ_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ASMODEAN_USER_ID, taxYear: ASMODEAN_TAX_YEAR, suffix, value });

const BRENNHOLZ_SLUG = "brennholz-keramik";

export const asmodeanFacts: TaxFactRow[] = [
  idFact("name.first", ASMODEAN.firstName),
  idFact("name.last", ASMODEAN.lastName),
  idFact("ssn", ASMODEAN.ssn),
  idFact("dob", "04/02/1979"),
  idFact("address.street", ASMODEAN.street),
  idFact("address.city", ASMODEAN.city),
  idFact("address.state", ASMODEAN.state),
  idFact("address.zip", ASMODEAN.zip),
  idFact("occupation", "Industrial designer"),
  idFact("phone", "775-555-0182"),
  fact(
    "wages",
    makeW2FactKey("sagebrush-product-design"),
    w2,
    "W-2 from Sagebrush Product Design.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey(BRENNHOLZ_SLUG),
    brennholz,
    "Stated by Asmodean from Brennholz Keramik GmbH's 2025 accounts and his adviser's Worksheet A.",
  ),
  // The CFC's own Form 8990 (law audit 8990-F4): a stand-alone CFC whose limit allows all of its interest.
  fact(
    "foreign",
    makeForeignCorporationForm8990FactKey(BRENNHOLZ_SLUG),
    {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 5400, "6": 130800, "8": 5400, "11": 22000, "18": 4200, "23": 4200 },
    },
    "Stated by Asmodean from Brennholz Keramik GmbH's 2025 Form 8990, figured from its accounts, in euros.",
  ),
  fact(
    "foreign",
    makeForeignCorporationScheduleHFactKey(BRENNHOLZ_SLUG),
    BRENNHOLZ_EARNINGS_AND_PROFITS,
    "Stated by Asmodean from his adviser's 2025 earnings and profits computation for Brennholz Keramik GmbH.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(BRENNHOLZ_SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    BRENNHOLZ_TESTED_INCOME,
    "Stated by Asmodean from Brennholz Keramik GmbH's 2025 accounts and his adviser's tested income computation.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(BRENNHOLZ_SLUG),
    BRENNHOLZ_SCHEDULE_A_SHARES,
    "Stated by Asmodean from his adviser's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(BRENNHOLZ_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Asmodean: no PTEP distributions from Brennholz Keramik GmbH in 2025.",
  ),
];
