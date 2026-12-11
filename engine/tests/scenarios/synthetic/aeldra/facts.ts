/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the foreign corporation she owns, from its
 * books (Form 5471 and its Schedule P have no input document of their own).
 */

import {
  FOREIGN_CORPORATION_DISTRIBUTIONS_PART,
  FOREIGN_CORPORATION_SCHEDULE_H_PART,
  FOREIGN_CORPORATION_SCHEDULE_Q_PART,
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  FOREIGN_CORPORATION_TRANSACTIONS_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationForm8990FactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  SCHEDULE_E_PART,
  SCHEDULE_J_PART,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  CORRIB_BALANCE_SHEET,
  CORRIB_INCOME_STATEMENT,
  CORRIB_OTHER_INFORMATION,
  CORRIB_SCHEDULE_P,
  CORRIB_SHAREHOLDER_INCOME,
} from "./corporation.js";
import {
  CORRIB_SCHEDULE_E,
  CORRIB_SCHEDULE_H,
  CORRIB_SCHEDULE_I_1,
  CORRIB_SCHEDULE_J,
  CORRIB_SCHEDULE_M,
  CORRIB_SCHEDULE_Q,
  CORRIB_SCHEDULE_R,
} from "./schedules.js";

export const AELDRA_USER_ID = "aeldra-integration";
export const AELDRA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: AELDRA_USER_ID,
  taxYear: AELDRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const AELDRA = {
  firstName: "Aeldra",
  lastName: "Thornwick",
  ssn: "400-00-5471",
  street: "2214 Bluebonnet Ridge Road",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = { line1: AELDRA.street, city: AELDRA.city, state: AELDRA.state, zip: AELDRA.zip };

// Her W-2 from a part-time job at an Austin outfitter (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pecan Hollow Outfitters LLC",
  employerEin: "00-0005471",
  employerAddress: {
    line1: "901 South Lamar Boulevard",
    city: "Austin",
    state: "TX",
    zip: "78704",
  },
  employee: { firstName: AELDRA.firstName, lastName: AELDRA.lastName, ssn: AELDRA.ssn, address },
  box1: 61000,
  box2: 7100,
  box3: 61000,
  box4: 3782,
  box5: 61000,
  box6: 884.5,
};

/*
 * Corrib Outdoor Supply Limited (made up): an Irish company she bought in
 * full in 2023. She is its sole shareholder (Categories 4 and 5a), so she
 * completes all six pages.
 */
const corrib: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 100,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Corrib Outdoor Supply Limited",
  address: "14 Quay Street, Galway H91 X2C4, Ireland",
  referenceId: "CORRIB2023",
  country: "Ireland",
  incorporationDate: "2019-06-12",
  principalPlaceOfBusiness: "Ireland",
  businessActivityCode: "423910",
  businessActivity: "Sporting and recreational goods wholesaler",
  functionalCurrency: "EUR",
  statutoryAgent: "Claddagh Company Secretarial Services, 3 Dock Road, Galway, Ireland",
  booksCustodian: "Corrib Outdoor Supply Limited, finance office, 14 Quay Street, Galway, Ireland",
  stockClasses: [
    { description: "Ordinary shares, EUR 1 par", sharesBeginning: 100000, sharesEnd: 100000 },
  ],
  usShareholders: [
    {
      nameAddressAndId: `${AELDRA.firstName} ${AELDRA.lastName}, ${AELDRA.street}, ${AELDRA.city}, ${AELDRA.state} ${AELDRA.zip}, ${AELDRA.ssn}`,
      holdings: [
        { description: "Ordinary shares, EUR 1 par", sharesBeginning: 100000, sharesEnd: 100000 },
      ],
      subpartFPercentage: 100,
    },
  ],
  directShareholders: [
    {
      nameAddressAndId: `${AELDRA.firstName} ${AELDRA.lastName}, ${AELDRA.street}, ${AELDRA.city}, ${AELDRA.state} ${AELDRA.zip}, ${AELDRA.ssn}`,
      holdings: [
        { description: "Ordinary shares, EUR 1 par", sharesBeginning: 100000, sharesEnd: 100000 },
      ],
    },
  ],
  incomeStatement: CORRIB_INCOME_STATEMENT,
  balanceSheet: CORRIB_BALANCE_SHEET,
  otherInformation: CORRIB_OTHER_INFORMATION,
  shareholderIncome: CORRIB_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: AELDRA_USER_ID, taxYear: AELDRA_TAX_YEAR, suffix, value });

export const aeldraFacts: TaxFactRow[] = [
  idFact("name.first", AELDRA.firstName),
  idFact("name.last", AELDRA.lastName),
  idFact("ssn", AELDRA.ssn),
  idFact("dob", "09/14/1981"),
  idFact("address.street", AELDRA.street),
  idFact("address.city", AELDRA.city),
  idFact("address.state", AELDRA.state),
  idFact("address.zip", AELDRA.zip),
  idFact("occupation", "Retail buyer"),
  idFact("phone", "512-555-0147"),
  fact("wages", makeW2FactKey("pecan-hollow-outfitters"), w2, "W-2 from Pecan Hollow Outfitters."),
  fact(
    "foreign",
    makeForeignCorporationFactKey("corrib-outdoor-supply"),
    corrib,
    "Stated by Aeldra from Corrib Outdoor Supply Limited's 2025 accounts and her adviser's Worksheets A and B.",
  ),
  // The CFC's own Form 8990 (law audit 8990-F4): a stand-alone CFC whose limit allows all of its interest.
  fact(
    "foreign",
    makeForeignCorporationForm8990FactKey("corrib-outdoor-supply"),
    {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 3600, "6": 92300, "8": 3600, "11": 7500, "18": 5200, "23": 5200 },
    },
    "Stated by Aeldra from Corrib Outdoor Supply Limited's 2025 Form 8990, figured from its accounts, in euros.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey("corrib-outdoor-supply"),
    CORRIB_SCHEDULE_P,
    "Stated by Aeldra from her PTEP accounts and her adviser's dollar basis of the distribution.",
  ),
  ...(
    [
      [SCHEDULE_E_PART, CORRIB_SCHEDULE_E],
      [FOREIGN_CORPORATION_SCHEDULE_H_PART, CORRIB_SCHEDULE_H],
      [FOREIGN_CORPORATION_TESTED_INCOME_PART, CORRIB_SCHEDULE_I_1],
      [SCHEDULE_J_PART, CORRIB_SCHEDULE_J],
      [FOREIGN_CORPORATION_TRANSACTIONS_PART, CORRIB_SCHEDULE_M],
      [FOREIGN_CORPORATION_SCHEDULE_Q_PART, CORRIB_SCHEDULE_Q],
      [FOREIGN_CORPORATION_DISTRIBUTIONS_PART, CORRIB_SCHEDULE_R],
    ] as const
  ).map(([part, value]) =>
    fact(
      "foreign",
      makeForeignCorporationPartFactKey("corrib-outdoor-supply", part),
      value,
      "Stated by Aeldra from Corrib Outdoor Supply Limited's 2025 accounts and her adviser's work papers.",
    ),
  ),
  // Schedule A (Form 8992): Schedule I-1 line 6 is 0, so the row has no pro rata share to state.
  fact(
    "foreign",
    makeCfcTestedItemFactKey("corrib-outdoor-supply"),
    {},
    "Stated by Aeldra: Corrib has no tested income or tested loss, so she has no pro rata share.",
  ),
];
