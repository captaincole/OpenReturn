/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the documents would print them,
 * and the answers the couple states.
 */

import {
  HSA_FAMILY_LIMIT_SHARE_KEY,
  SPOUSE_KEYS,
  hsaKeysFor,
  makeHsaDistributionFactKey,
  makeW2FactKey,
  type HsaDistributionFactValue,
  type LastMonthRuleFailure,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CARLINYA_USER_ID = "carlinya-integration";
export const CARLINYA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CARLINYA_USER_ID,
  taxYear: CARLINYA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CARLINYA = {
  firstName: "Carlinya",
  lastName: "Oskarsen",
  ssn: "400-00-8889",
  street: "2208 Cedar Hollow Lane",
  city: "Spokane",
  state: "WA",
  zip: "99203",
};

export const LEWIN = { firstName: "Lewin", lastName: "Oskarsen", ssn: "400-00-8890" };

const address = {
  line1: CARLINYA.street,
  city: CARLINYA.city,
  state: CARLINYA.state,
  zip: CARLINYA.zip,
};

// Carlinya's W-2 (made up): $3,000 of HSA contributions through payroll, code W.
const carlinyaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Basin Water District",
  employerEin: "00-0008889",
  employerAddress: { line1: "410 Riverside Way", city: "Spokane", state: "WA", zip: "99201" },
  employee: {
    firstName: CARLINYA.firstName,
    lastName: CARLINYA.lastName,
    ssn: CARLINYA.ssn,
    address,
  },
  box1: 78000,
  box2: 7400,
  box3: 81000,
  box4: 5022,
  box5: 81000,
  box6: 1174.5,
  box12: [{ code: "W", amount: 3000 }],
};

// Lewin's W-2 (made up): $1,200 of HSA contributions through payroll, code W.
const lewinW2: W2FactValue = {
  owner: "spouse",
  employerName: "Palouse Freight Brokers LLC",
  employerEin: "00-0008890",
  employerAddress: { line1: "88 Division Street", city: "Spokane", state: "WA", zip: "99202" },
  employee: { firstName: LEWIN.firstName, lastName: LEWIN.lastName, ssn: LEWIN.ssn, address },
  box1: 52000,
  box2: 4100,
  box3: 53200,
  box4: 3298.4,
  box5: 53200,
  box6: 771.4,
  box12: [{ code: "W", amount: 1200 }],
};

/*
 * Carlinya's 1099-SA (made up): $4,800 out of her HSA in 2025, code 1. $800 of
 * it went into her other HSA within 60 days (a rollover).
 */
const carlinyaSa: HsaDistributionFactValue = {
  payerName: "Evergreen Health Savings Trust",
  payerTin: "00-0008891",
  box1: 4800,
  box3: "1",
  box5: "HSA",
  owner: "taxpayer",
};

const taxpayer = hsaKeysFor("taxpayer");
const spouse = hsaKeysFor("spouse");

/*
 * Lewin joined Carlinya's family HDHP on December 1, 2024, contributed $5,150
 * for 2024 under the last-month rule (half of the $8,300 family limit, plus
 * $1,000 at 55), and left the HDHP on December 15, 2025, for his new
 * employer's plan: he failed the testing period in 2025.
 */
const lewinFailure: LastMonthRuleFailure = {
  contributed: 5150,
  selfOnlyMonths: 0,
  familyMonths: 1,
  familyLimitShare: 50,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CARLINYA_USER_ID, taxYear: CARLINYA_TAX_YEAR, suffix, value });
const hsa = (key: string, value: unknown, note: string) => fact("hsa", key, value, note);

const identity: TaxFactRow[] = [
  idFact("name.first", CARLINYA.firstName),
  idFact("name.last", CARLINYA.lastName),
  idFact("ssn", CARLINYA.ssn),
  idFact("dob", "07/20/1960"),
  idFact("address.street", CARLINYA.street),
  idFact("address.city", CARLINYA.city),
  idFact("address.state", CARLINYA.state),
  idFact("address.zip", CARLINYA.zip),
  idFact("occupation", "Water quality engineer"),
  idFact("phone", "509-555-0142"),
  fact("identity", SPOUSE_KEYS.firstName, LEWIN.firstName, "Stated by Carlinya."),
  fact("identity", SPOUSE_KEYS.lastName, LEWIN.lastName, "Stated by Carlinya."),
  fact("identity", SPOUSE_KEYS.occupation, "Freight dispatcher", "Stated by Carlinya."),
  fact("identity", SPOUSE_KEYS.ssn, LEWIN.ssn, "Lewin's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "03/02/1966", "Stated by Lewin."),
];

const carlinyaHsa: TaxFactRow[] = [
  hsa(taxpayer.coverageType, "family", "Stated: family HDHP through her employer all of 2025."),
  hsa(taxpayer.coverageMonths, 12, "Stated: eligible on the 1st of every month; Medicare delayed."),
  hsa(taxpayer.medicareMonths, 0, "Stated: not enrolled in Medicare in 2025 (delayed)."),
  hsa(taxpayer.ownContributions, 2500, "Stated: $2,500 deposited to her HSA for 2025."),
  hsa(taxpayer.rolledOverOrExcessWithdrawn, 800, "Stated: $800 rolled over to her other HSA."),
  hsa(taxpayer.distributionsAllQualified, false, "Stated: some withdrawals were not medical."),
  hsa(taxpayer.qualifiedMedicalExpensesPaid, 2900, "Stated: $2,900 paid medical bills."),
  hsa(taxpayer.disabled, false, "Stated: not disabled."),
  hsa(
    taxpayer.taxableBeforeException,
    700,
    "Stated: $700 of the non-medical withdrawals came before July 20.",
  ),
  fact(
    "hsa",
    makeHsaDistributionFactKey("evergreen-hsa", "code-1"),
    carlinyaSa,
    "1099-SA from Evergreen Health Savings Trust.",
  ),
];

const lewinHsa: TaxFactRow[] = [
  hsa(spouse.coverageType, "family", "Stated: on Carlinya's family HDHP until December 15, 2025."),
  hsa(spouse.coverageMonths, 12, "Stated: eligible on the 1st of every month of 2025."),
  hsa(spouse.eligibleOnDecember1, true, "Stated: covered on December 1, 2025."),
  hsa(spouse.ownContributions, 1000, "Stated: $1,000 deposited to his HSA for 2025."),
  hsa(
    spouse.fundingDistribution,
    2000,
    "Stated: $2,000 moved from his IRA to his HSA in September 2025.",
  ),
  hsa(
    spouse.lastMonthRuleFailure,
    lewinFailure,
    "Stated: 2024 contributions under the last-month rule.",
  ),
  hsa(
    spouse.fundingDistributionFailure,
    2000,
    "Stated: left the HDHP within 12 months of the IRA transfer.",
  ),
];

export const carlinyaFacts: TaxFactRow[] = [
  ...identity,
  fact(
    "wages",
    makeW2FactKey("inland-basin-water"),
    carlinyaW2,
    "W-2 from Inland Basin Water District.",
  ),
  fact("wages", makeW2FactKey("palouse-freight"), lewinW2, "W-2 from Palouse Freight Brokers."),
  ...carlinyaHsa,
  ...lewinHsa,
  hsa(
    HSA_FAMILY_LIMIT_SHARE_KEY,
    60,
    "Stated: the couple put 60% of the family limit on Carlinya's HSA.",
  ),
];
