/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the foreign corporation she owns, from its
 * books and tax returns (Form 5471 and its schedules have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  SCHEDULE_E_PART,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  KESTREL_BALANCE_SHEET,
  KESTREL_INCOME_STATEMENT,
  KESTREL_OTHER_INFORMATION,
  KESTREL_SCHEDULE_A_SHARES,
  KESTREL_SHAREHOLDER_INCOME,
  KESTREL_TESTED_INCOME,
} from "./corporation.js";
import { KESTREL_SCHEDULE_E } from "./scheduleE.js";

export const LANFEAR_USER_ID = "lanfear-integration";
export const LANFEAR_TAX_YEAR = 2025;
export const KESTREL_SLUG = "kestrel-marine";

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LANFEAR_USER_ID,
  taxYear: LANFEAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const LANFEAR = {
  firstName: "Lanfear",
  lastName: "Corvane",
  ssn: "400-00-5472",
  street: "77 Harbor Light Lane",
  city: "Galveston",
  state: "TX",
  zip: "77550",
};

const address = {
  line1: LANFEAR.street,
  city: LANFEAR.city,
  state: LANFEAR.state,
  zip: LANFEAR.zip,
};

// Her W-2 as a marine engineer at a Galveston shipyard (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Bolivar Roads Shipwrights Inc",
  employerEin: "00-0005472",
  employerAddress: {
    line1: "4100 Port Industrial Boulevard",
    city: "Galveston",
    state: "TX",
    zip: "77554",
  },
  employee: { firstName: LANFEAR.firstName, lastName: LANFEAR.lastName, ssn: LANFEAR.ssn, address },
  box1: 142000,
  box2: 24800,
  box3: 142000,
  box4: 8804,
  box5: 142000,
  box6: 2059,
};

const shareholder = `${LANFEAR.firstName} ${LANFEAR.lastName}, ${LANFEAR.street}, ${LANFEAR.city}, ${LANFEAR.state} ${LANFEAR.zip}, ${LANFEAR.ssn}`;
const holdings = [
  { description: "Ordinary shares, EUR 1 par", sharesBeginning: 200000, sharesEnd: 200000 },
];

/*
 * Kestrel Marine Components B.V. (made up): a Dutch maker of marine parts that
 * she owns in full (Categories 4 and 5a), so she completes all six pages of
 * Form 5471 and separate Schedule E with Schedule E-1.
 */
const kestrel: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 100,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Kestrel Marine Components B.V.",
  address: "Havenstraat 18, 3011 AB Rotterdam, Netherlands",
  referenceId: "KESTREL2019",
  country: "Netherlands",
  incorporationDate: "2019-03-04",
  principalPlaceOfBusiness: "Netherlands",
  businessActivityCode: "336610",
  businessActivity: "Ship and boat parts manufacturing",
  functionalCurrency: "EUR",
  booksCustodian: "Kestrel Marine Components B.V., Havenstraat 18, Rotterdam, Netherlands",
  stockClasses: holdings,
  usShareholders: [{ nameAddressAndId: shareholder, holdings, subpartFPercentage: 100 }],
  directShareholders: [{ nameAddressAndId: shareholder, holdings }],
  incomeStatement: KESTREL_INCOME_STATEMENT,
  balanceSheet: KESTREL_BALANCE_SHEET,
  otherInformation: KESTREL_OTHER_INFORMATION,
  shareholderIncome: KESTREL_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LANFEAR_USER_ID, taxYear: LANFEAR_TAX_YEAR, suffix, value });

export const lanfearFacts: TaxFactRow[] = [
  idFact("name.first", LANFEAR.firstName),
  idFact("name.last", LANFEAR.lastName),
  idFact("ssn", LANFEAR.ssn),
  idFact("dob", "02/11/1979"),
  idFact("address.street", LANFEAR.street),
  idFact("address.city", LANFEAR.city),
  idFact("address.state", LANFEAR.state),
  idFact("address.zip", LANFEAR.zip),
  idFact("occupation", "Marine engineer"),
  idFact("phone", "409-555-0172"),
  fact(
    "wages",
    makeW2FactKey("bolivar-roads-shipwrights"),
    w2,
    "W-2 from Bolivar Roads Shipwrights.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey(KESTREL_SLUG),
    kestrel,
    "Stated by Lanfear from Kestrel Marine Components B.V.'s 2025 accounts and her adviser's Worksheet A.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(KESTREL_SLUG, SCHEDULE_E_PART),
    KESTREL_SCHEDULE_E,
    "Stated by Lanfear from Kestrel's 2025 tax assessments and her adviser's Schedule E-1 tax pool records.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(KESTREL_SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    KESTREL_TESTED_INCOME,
    "Stated by Lanfear from Kestrel's 2025 accounts and her adviser's tested income computation.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(KESTREL_SLUG),
    KESTREL_SCHEDULE_A_SHARES,
    "Stated by Lanfear from her adviser's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(KESTREL_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Lanfear: no PTEP distributions from Kestrel Marine Components B.V. in 2025.",
  ),
];
