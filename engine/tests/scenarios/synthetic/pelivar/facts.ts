/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents beyond the W-2 boxes: the foreign corporation's answers are her
 * statements from its books (Form 5471 and Schedules P and R have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationDistributionsFactKey,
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
  ZEEWIND_BALANCE_SHEET,
  ZEEWIND_DISTRIBUTIONS,
  ZEEWIND_INCOME_STATEMENT,
  ZEEWIND_OTHER_INFORMATION,
  ZEEWIND_SCHEDULE_A_SHARES,
  ZEEWIND_SCHEDULE_P,
  ZEEWIND_SHAREHOLDER_INCOME,
  ZEEWIND_TESTED_INCOME,
} from "./corporation.js";

export const PELIVAR_USER_ID = "pelivar-integration";
export const PELIVAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: PELIVAR_USER_ID,
  taxYear: PELIVAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const PELIVAR = {
  firstName: "Pelivar",
  lastName: "Ashgrove",
  ssn: "400-00-5472",
  street: "1180 Sagebrush Lane",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = {
  line1: PELIVAR.street,
  city: PELIVAR.city,
  state: PELIVAR.state,
  zip: PELIVAR.zip,
};

// Her W-2 from a Reno engineering firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Meadows Sensing LLC",
  employerEin: "00-0005472",
  employerAddress: { line1: "75 Kietzke Lane", city: "Reno", state: "NV", zip: "89502" },
  employee: { firstName: PELIVAR.firstName, lastName: PELIVAR.lastName, ssn: PELIVAR.ssn, address },
  box1: 88000,
  box2: 11200,
  box3: 88000,
  box4: 5456,
  box5: 88000,
  box6: 1276,
};

const ZEEWIND_SLUG = "zeewind-instrumenten";
const HER_ROW = `${PELIVAR.firstName} ${PELIVAR.lastName}, ${PELIVAR.street}, ${PELIVAR.city}, ${PELIVAR.state} ${PELIVAR.zip}, ${PELIVAR.ssn}`;
const HARBOR_ROW = "Harbor Gauge Corporation, 400 Pier Road, Wilmington, DE 19801, 00-0007321";
const holding = (shares: number) => [
  { description: "Ordinary shares, EUR 1 par", sharesBeginning: shares, sharesEnd: shares },
];

/*
 * Zeewind Instrumenten B.V. (made up): a Dutch maker of marine instruments.
 * She owns 60% (Categories 4 and 5a); Harbor Gauge Corporation, a U.S.
 * company, owns the other 40%.
 */
const zeewind: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 60,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Zeewind Instrumenten B.V.",
  address: "Havenkade 22, 1013 BA Amsterdam, Netherlands",
  referenceId: "ZEEWIND2021",
  country: "Netherlands",
  incorporationDate: "2016-04-08",
  principalPlaceOfBusiness: "Netherlands",
  businessActivityCode: "334500",
  businessActivity: "Marine navigational and measuring instruments",
  functionalCurrency: "EUR",
  booksCustodian: "Zeewind Instrumenten B.V., finance office, Havenkade 22, Amsterdam",
  stockClasses: [
    { description: "Ordinary shares, EUR 1 par", sharesBeginning: 200000, sharesEnd: 200000 },
  ],
  usShareholders: [
    { nameAddressAndId: HER_ROW, holdings: holding(120000), subpartFPercentage: 60 },
    { nameAddressAndId: HARBOR_ROW, holdings: holding(80000), subpartFPercentage: 40 },
  ],
  directShareholders: [
    { nameAddressAndId: HER_ROW, holdings: holding(120000) },
    { nameAddressAndId: HARBOR_ROW, holdings: holding(80000) },
  ],
  incomeStatement: ZEEWIND_INCOME_STATEMENT,
  balanceSheet: ZEEWIND_BALANCE_SHEET,
  otherInformation: ZEEWIND_OTHER_INFORMATION,
  shareholderIncome: ZEEWIND_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: PELIVAR_USER_ID, taxYear: PELIVAR_TAX_YEAR, suffix, value });

export const pelivarFacts: TaxFactRow[] = [
  idFact("name.first", PELIVAR.firstName),
  idFact("name.last", PELIVAR.lastName),
  idFact("ssn", PELIVAR.ssn),
  idFact("dob", "03/22/1979"),
  idFact("address.street", PELIVAR.street),
  idFact("address.city", PELIVAR.city),
  idFact("address.state", PELIVAR.state),
  idFact("address.zip", PELIVAR.zip),
  idFact("occupation", "Sensor engineer"),
  idFact("phone", "775-555-0182"),
  fact("wages", makeW2FactKey("truckee-meadows-sensing"), w2, "W-2 from Truckee Meadows Sensing."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(ZEEWIND_SLUG),
    zeewind,
    "Stated by Pelivar from Zeewind Instrumenten B.V.'s 2025 accounts.",
  ),
  fact(
    "foreign",
    makeForeignCorporationDistributionsFactKey(ZEEWIND_SLUG),
    ZEEWIND_DISTRIBUTIONS,
    "Stated by Pelivar from Zeewind's 2025 distribution records and its E&P and PTEP accounts.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(ZEEWIND_SLUG),
    ZEEWIND_SCHEDULE_P,
    "Stated by Pelivar from her PTEP accounts and her adviser's dollar basis of each distribution.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(ZEEWIND_SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    ZEEWIND_TESTED_INCOME,
    "Stated by Pelivar from Zeewind Instrumenten B.V.'s 2025 accounts and her adviser's tested income computation.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(ZEEWIND_SLUG),
    ZEEWIND_SCHEDULE_A_SHARES,
    "Stated by Pelivar from her adviser's pro rata share computation for 2025.",
  ),
];
