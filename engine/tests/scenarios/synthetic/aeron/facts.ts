/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the 1099-R and W-2 boxes as the documents
 * would print them, and the answers the couple states.
 */

import {
  SPOUSE_KEYS,
  makeRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
  makeRothIraFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type RetirementDistributionFactValue,
  type RothIraFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const AERON_USER_ID = "aeron-integration";
export const AERON_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: AERON_USER_ID,
  taxYear: AERON_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const AERON = {
  firstName: "Aeron",
  lastName: "Valcourt",
  ssn: "400-00-8606",
  street: "2251 Juniper Mesa Court",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

export const ILVANE = { firstName: "Ilvane", lastName: "Valcourt", ssn: "400-00-8607" };

const address = { line1: AERON.street, city: AERON.city, state: AERON.state, zip: AERON.zip };

// Aeron's W-2 from Red Rock Survey Partners (made up): covered by a 401(k).
const aeronW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Red Rock Survey Partners LLC",
  employerEin: "00-0008606",
  employerAddress: {
    line1: "400 Paseo Verde Parkway",
    city: "Henderson",
    state: "NV",
    zip: "89012",
  },
  employee: { firstName: AERON.firstName, lastName: AERON.lastName, ssn: AERON.ssn, address },
  box1: 168000,
  box2: 31000,
  box3: 176100,
  box4: 10918.2,
  box5: 176100,
  box6: 2553.45,
  box12: [{ code: "D", amount: 8100 }],
  box13: { retirementPlan: true },
};

// Ilvane's W-2 from Sunrise Valley Library District (made up).
const ilvaneW2: W2FactValue = {
  owner: "spouse",
  employerName: "Sunrise Valley Library District",
  employerEin: "00-0008607",
  employerAddress: { line1: "1550 Wigwam Parkway", city: "Henderson", state: "NV", zip: "89074" },
  employee: { firstName: ILVANE.firstName, lastName: ILVANE.lastName, ssn: ILVANE.ssn, address },
  box1: 52000,
  box2: 5200,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
};

/*
 * 1099-R from Lake Mead Trust Company (made up): Aeron's traditional IRA paid
 * $12,000 in March and a $5,000 qualified adoption distribution in August,
 * code 7 (he is 63).
 */
const aeronIraDistributions: RetirementDistributionFactValue = {
  payerName: "Lake Mead Trust Company",
  owner: "taxpayer",
  box1: 17000,
  box2a: 17000,
  box2b: { taxableAmountNotDetermined: true },
  box4: 1700,
  box7: "7",
  box7IraSepSimple: true,
};

// 1099-R from Lake Mead Trust Company: $20,000 converted to a Roth IRA in October (code 7).
const aeronConversion: RetirementDistributionFactValue = {
  payerName: "Lake Mead Trust Company",
  owner: "taxpayer",
  box1: 20000,
  box2a: 20000,
  box2b: { taxableAmountNotDetermined: true },
  box7: "7",
  box7IraSepSimple: true,
};

/*
 * 1099-R from Black Mountain Brokerage (made up): Ilvane put $7,000 in a new
 * traditional IRA in March 2025 and converted all of it, $7,050 with
 * earnings, to her Roth IRA in May (code 7: she is 63).
 */
const ilvaneConversion: RetirementDistributionFactValue = {
  payerName: "Black Mountain Brokerage",
  owner: "spouse",
  box1: 7050,
  box2a: 7050,
  box2b: { taxableAmountNotDetermined: true },
  box7: "7",
  box7IraSepSimple: true,
};

/*
 * 1099-R from Black Mountain Brokerage: Ilvane took $4,000 from her Roth IRA,
 * code T (she is 63; her first Roth IRA was opened for 2022).
 */
const ilvaneRoth: RetirementDistributionFactValue = {
  payerName: "Black Mountain Brokerage",
  owner: "spouse",
  box1: 4000,
  box2b: { taxableAmountNotDetermined: true },
  box7: "T",
  box7IraSepSimple: false,
};

/*
 * Aeron's Form 8606 answers. $8,000 nondeductible for 2025, $3,000 of it paid
 * in February 2026. $18,000 basis on his 2024 Form 8606 line 14, and $400 on
 * line 6 of his 2024 Line 15c Worksheet. IRAs worth $152,000 on December 31.
 * He repaid $2,000 of the adoption distribution in November 2025.
 */
const aeronIra: TraditionalIraFactValue = {
  nondeductibleContributions: 8000,
  contributionsMadeIn2026: 3000,
  basisPriorYears: 18000,
  yearEndValue: 152000,
  convertedToRoth: 20000,
  repaymentsIn2025: 2000,
  repayableDistributions: 5000,
  repaymentsOfRepayableDistributions: 2000,
  earlierWorksheetBasis: 400,
};

/* Ilvane's Form 8606 Part I answers: the $7,000 is nondeductible; no other traditional IRA. */
const ilvaneIra: TraditionalIraFactValue = {
  nondeductibleContributions: 7000,
  contributionsMadeIn2026: 0,
  basisPriorYears: 0,
  yearEndValue: 0,
  convertedToRoth: 7050,
};

/*
 * Ilvane's Form 8606 Part III answers. Regular contribution basis $3,000 on
 * her 2024 Form 8606, plus $1,500 from line 5 of her 2024 Line 25c Worksheet
 * (a 2024 distribution she repaid); conversion basis $6,000 from before 2025
 * (line 24 would add her 2025 conversion; her line 23 is 0, so it is blank).
 */
const ilvaneRothAnswers: RothIraFactValue = {
  notOnLine19: 0,
  contributionBasis: 3000,
  earlierWorksheetBasis: 1500,
  conversionAndRolloverBasis: 6000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: AERON_USER_ID, taxYear: AERON_TAX_YEAR, suffix, value });

export const aeronFacts: TaxFactRow[] = [
  idFact("name.first", AERON.firstName),
  idFact("name.last", AERON.lastName),
  idFact("ssn", AERON.ssn),
  idFact("dob", "04/11/1962"),
  idFact("address.street", AERON.street),
  idFact("address.city", AERON.city),
  idFact("address.state", AERON.state),
  idFact("address.zip", AERON.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "702-555-0186"),
  fact("identity", SPOUSE_KEYS.firstName, ILVANE.firstName, "Stated by Aeron."),
  fact("identity", SPOUSE_KEYS.lastName, ILVANE.lastName, "Stated by Aeron."),
  fact("identity", SPOUSE_KEYS.occupation, "Librarian", "Stated by Aeron."),
  fact("identity", SPOUSE_KEYS.ssn, ILVANE.ssn, "Ilvane's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "09/02/1962", "Stated by Ilvane."),
  fact("wages", makeW2FactKey("red-rock-survey"), aeronW2, "W-2 from Red Rock Survey Partners."),
  fact("wages", makeW2FactKey("sunrise-valley"), ilvaneW2, "W-2 from Sunrise Valley Library."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("lake-mead-trust", "distributions"),
    aeronIraDistributions,
    "1099-R from Lake Mead Trust Company, IRA distributions.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("lake-mead-trust", "conversion"),
    aeronConversion,
    "1099-R from Lake Mead Trust Company, the Roth conversion.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("black-mountain", "conversion"),
    ilvaneConversion,
    "1099-R from Black Mountain Brokerage, the Roth conversion.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("black-mountain", "roth"),
    ilvaneRoth,
    "1099-R from Black Mountain Brokerage, Roth IRA.",
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("taxpayer"),
    aeronIra,
    "Stated by Aeron: 2025 contributions, 2024 Form 8606 line 14 and Line 15c Worksheet, December 31 statement, adoption repayment.",
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("spouse"),
    ilvaneIra,
    "Stated by Ilvane: $7,000 nondeductible for 2025, paid in March 2025; no traditional IRA left on December 31.",
  ),
  fact(
    "retirement",
    makeRothIraFactKey("spouse"),
    ilvaneRothAnswers,
    "Stated by Ilvane: 2024 Form 8606 lines 22 and 24, and line 5 of her 2024 Line 25c Worksheet.",
  ),
  fact(
    "retirement",
    makeRothContributionFor2020OrEarlierKey("spouse"),
    false,
    "Stated by Ilvane: her first Roth IRA contribution was for 2022.",
  ),
];
