/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers he states about the foreign corporation he owns part of,
 * from its books (Form 5471 and its Schedules H, J and R have no input document).
 */

import {
  makeForeignCorporationDistributionsFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleHFactKey,
  makeForeignCorporationScheduleJFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { FJELLVIK_SCHEDULE_H, FJELLVIK_SCHEDULE_R } from "./scheduleH.js";
import { FJELLVIK_SCHEDULE_J } from "./scheduleJ.js";

export const AGINOR_USER_ID = "aginor-integration";
export const AGINOR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: AGINOR_USER_ID,
  taxYear: AGINOR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const AGINOR = {
  firstName: "Aginor",
  lastName: "Brannholt",
  ssn: "400-00-5472",
  street: "7731 Cedar Bluff Lane",
  city: "Spokane",
  state: "WA",
  zip: "99223",
};

const address = { line1: AGINOR.street, city: AGINOR.city, state: AGINOR.state, zip: AGINOR.zip };

const AGINOR_ENTRY = `${AGINOR.firstName} ${AGINOR.lastName}, ${AGINOR.street}, ${AGINOR.city}, ${AGINOR.state} ${AGINOR.zip}, ${AGINOR.ssn}`;
const PARTNER_ENTRY =
  "Palouse Geodesy Holdings Inc., 410 West Riverside Avenue, Spokane, WA 99201, 00-0005472";
const SHARES = "Ordinary shares, NOK 10 par";

// His W-2 from a Spokane engineering firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Range Engineering LLC",
  employerEin: "00-0005473",
  employerAddress: {
    line1: "1200 North Monroe Street",
    city: "Spokane",
    state: "WA",
    zip: "99201",
  },
  employee: { firstName: AGINOR.firstName, lastName: AGINOR.lastName, ssn: AGINOR.ssn, address },
  box1: 138000,
  box2: 21400,
  box3: 138000,
  box4: 8556,
  box5: 138000,
  box6: 2001,
};

/*
 * Fjellvik Survey Instruments AS (made up): a Norwegian maker of survey
 * instruments. He owns 40%; a U.S. corporation owns the other 60%, so it is a
 * controlled foreign corporation and he is a U.S. shareholder without control:
 * Category 5a only. He completes Schedule B Part II, Schedule G, Schedule I
 * and separate Schedule J.
 */
const fjellvik: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["5a"],
  votingStockPercentage: 40,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Fjellvik Survey Instruments AS",
  address: "Strandgaten 18, 5013 Bergen, Norway",
  referenceId: "FJELLVIK2019",
  country: "Norway",
  incorporationDate: "2011-03-22",
  principalPlaceOfBusiness: "Norway",
  businessActivityCode: "334500",
  businessActivity: "Measuring and controlling device manufacturing",
  functionalCurrency: "NOK",
  directShareholders: [
    {
      nameAddressAndId: AGINOR_ENTRY,
      holdings: [{ description: SHARES, sharesBeginning: 40000, sharesEnd: 40000 }],
    },
    {
      nameAddressAndId: PARTNER_ENTRY,
      holdings: [{ description: SHARES, sharesBeginning: 60000, sharesEnd: 60000 }],
    },
  ],
  otherInformation: {
    ownsForeignPartnershipInterest: false,
    ownsTrustInterest: false,
    ownsDisregardedEntitiesOrBranches: false,
    hasQbuWithOtherCurrency: false,
    baseErosionPaymentOrBenefit: false,
    section267ADisallowed: false,
    costSharingArrangement: false,
    triangularReorganizationStock: false,
    section367dIntangibles: false,
    expatriatedForeignSubsidiary: false,
    reportableTransaction: false,
    section901mDisqualifiedTax: false,
    section909Taxes: true,
    line14Yes: false,
    section163jDisallowed: false,
    section163jCarryforward: false,
    extraordinaryReduction: false,
    safeHavenLoanWithinRange: false,
    safeHavenLoanOutsideRange: false,
    topUpTaxPaid: false,
    section304Transaction: false,
  },
  // His 40% share of the passive subpart F income, in dollars (his adviser's Worksheet A line 53).
  shareholderIncome: {
    foreignPersonalHoldingCompanyIncome: 6800,
    incomeBlocked: false,
    incomeUnblocked: false,
    hasExtraordinaryDispositionAccount: false,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: AGINOR_USER_ID, taxYear: AGINOR_TAX_YEAR, suffix, value });

const FJELLVIK_SLUG = "fjellvik-survey-instruments";

export const aginorFacts: TaxFactRow[] = [
  idFact("name.first", AGINOR.firstName),
  idFact("name.last", AGINOR.lastName),
  idFact("ssn", AGINOR.ssn),
  idFact("dob", "04/02/1976"),
  idFact("address.street", AGINOR.street),
  idFact("address.city", AGINOR.city),
  idFact("address.state", AGINOR.state),
  idFact("address.zip", AGINOR.zip),
  idFact("occupation", "Survey engineer"),
  idFact("phone", "509-555-0182"),
  fact(
    "wages",
    makeW2FactKey("inland-range-engineering"),
    w2,
    "W-2 from Inland Range Engineering.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey(FJELLVIK_SLUG),
    fjellvik,
    "Stated by Aginor from Fjellvik Survey Instruments AS's 2025 accounts and his adviser's Worksheet A.",
  ),
  fact(
    "foreign",
    makeForeignCorporationScheduleJFactKey(FJELLVIK_SLUG),
    FJELLVIK_SCHEDULE_J,
    "Stated by Aginor from Fjellvik Survey Instruments AS's 2025 E&P schedules, by separate category.",
  ),
  fact(
    "foreign",
    makeForeignCorporationScheduleHFactKey(FJELLVIK_SLUG),
    FJELLVIK_SCHEDULE_H,
    "Stated by Aginor from Fjellvik Survey Instruments AS's 2025 accounts and E&P schedules.",
  ),
  fact(
    "foreign",
    makeForeignCorporationDistributionsFactKey(FJELLVIK_SLUG),
    FJELLVIK_SCHEDULE_R,
    "Stated by Aginor from Fjellvik Survey Instruments AS's 2025 board minutes and E&P schedules.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(FJELLVIK_SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Aginor: no PTEP distributions from Fjellvik Survey Instruments AS in 2025.",
  ),
];
