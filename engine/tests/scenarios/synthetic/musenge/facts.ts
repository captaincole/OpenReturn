/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the documents would print them,
 * and the answers the couple states.
 */

import {
  FEDERAL_RETURN_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  makeEstimatedTaxPaymentFactKey,
  makeRefundDepositFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type DatedAmountFactValue,
  type OtherNotationFactValue,
  type RefundDepositAccountFactValue,
  type RetirementDistributionFactValue,
  type ReturnPreparerFactValue,
  type ThirdPartyDesigneeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MUSENGE_USER_ID = "musenge-integration";
export const MUSENGE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MUSENGE_USER_ID,
  taxYear: MUSENGE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MUSENGE = {
  firstName: "Musenge",
  lastName: "Kalaba",
  ssn: "400-00-1040",
  street: "2280 Desert Marigold Lane",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

export const CHANDA = { firstName: "Chanda", lastName: "Kalaba", ssn: "400-00-1041" };

const address = {
  line1: MUSENGE.street,
  city: MUSENGE.city,
  state: MUSENGE.state,
  zip: MUSENGE.zip,
};

// Musenge's W-2 from the Army (made up): $9,000 of nontaxable combat pay, code Q.
const armyW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Defense Finance and Accounting Service",
  employerEin: "00-0001040",
  employerAddress: { line1: "8899 E 56th Street", city: "Indianapolis", state: "IN", zip: "46249" },
  employee: { firstName: MUSENGE.firstName, lastName: MUSENGE.lastName, ssn: MUSENGE.ssn, address },
  box1: 52000,
  box2: 4100,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
  box12: [{ code: "Q", amount: 9000 }],
};

// Chanda's pension from the city firefighters' plan (made up): a governmental plan, code 7.
const firePension: RetirementDistributionFactValue = {
  payerName: "Silver State Firefighters Pension Trust",
  owner: "spouse",
  box1: 30000,
  box2a: 30000,
  box4: 3000,
  box7: "7",
  box7IraSepSimple: false,
};

// Chanda's traditional IRA (made up): $12,000, of which $5,000 went straight to a charity.
const iraDistribution: RetirementDistributionFactValue = {
  payerName: "Red Rock Savings Bank",
  owner: "spouse",
  box1: 12000,
  box2a: 12000,
  box4: 1200,
  box7: "7",
  box7IraSepSimple: true,
};

const estimatedPayment: DatedAmountFactValue = { date: "2025-01-15", amount: 1500 };

const refundAccount: RefundDepositAccountFactValue = {
  routingNumber: "321270742",
  accountNumber: "8810-44721",
  accountType: "checking",
};

const otherNotation: OtherNotationFactValue = {
  notation: "Disaster relief",
  detail: "NV wildfire declaration",
};

const designee: ThirdPartyDesigneeFactValue = {
  authorized: true,
  name: "Bwalya Mumba",
  phone: "702-555-0163",
  pin: "40817",
};

const preparer: ReturnPreparerFactValue = {
  name: "Nalishebo Phiri",
  ptin: "P00104010",
  phone: "702-555-0177",
  firmAddress: "41 Water St, Henderson, NV 89015",
  selfEmployed: true,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MUSENGE_USER_ID, taxYear: MUSENGE_TAX_YEAR, suffix, value });

const stated = (key: string, value: unknown, note: string) => fact("other", key, value, note);

const identity: TaxFactRow[] = [
  idFact("name.first", MUSENGE.firstName),
  idFact("name.last", MUSENGE.lastName),
  idFact("ssn", MUSENGE.ssn),
  idFact("dob", "06/14/1979"),
  idFact("address.street", MUSENGE.street),
  idFact("address.city", MUSENGE.city),
  idFact("address.state", MUSENGE.state),
  idFact("address.zip", MUSENGE.zip),
  idFact("occupation", "Army staff sergeant"),
  idFact("phone", "702-555-0140"),
  idFact("email", "musenge.kalaba@example.com"),
  fact("identity", SPOUSE_KEYS.firstName, CHANDA.firstName, "Stated by Musenge."),
  fact("identity", SPOUSE_KEYS.lastName, CHANDA.lastName, "Stated by Musenge."),
  fact("identity", SPOUSE_KEYS.occupation, "Retired firefighter", "Stated by Chanda."),
  fact("identity", SPOUSE_KEYS.ssn, CHANDA.ssn, "Chanda's 1099-R."),
  fact("identity", SPOUSE_KEYS.dob, "02/09/1953", "Stated by Chanda."),
];

const documents: TaxFactRow[] = [
  fact("wages", makeW2FactKey("dfas"), armyW2, "W-2 from DFAS, Musenge's Army pay."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("silver-state-fire", "pension"),
    firePension,
    "1099-R from Silver State Firefighters Pension Trust.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("red-rock-savings", "ira"),
    iraDistribution,
    "1099-R from Red Rock Savings Bank, Chanda's traditional IRA.",
  ),
];

const keys = FEDERAL_RETURN_KEYS;
const answers: TaxFactRow[] = [
  stated(
    keys.filedPursuant91002,
    true,
    "Stated: the return makes a late election under 301.9100-2.",
  ),
  stated(keys.combatZone, "Kuwait", "Stated by Musenge: served in Kuwait, March to October 2025."),
  stated(keys.otherNotation, otherNotation, "Stated: the disaster designation for the return."),
  stated(keys.presidentialCampaignTaxpayer, true, "Stated by Musenge: $3 to the fund."),
  stated(keys.presidentialCampaignSpouse, true, "Stated by Chanda: $3 to the fund."),
  fact("wages", keys.householdEmployeeWages, 2400, "Stated by Chanda: nanny pay, no W-2."),
  fact("wages", keys.medicaidWaiverPayments, 3100, "Stated by Chanda: taxable waiver pay, no W-2."),
  stated(keys.combatPayElection, true, "Stated by Musenge: include combat pay for the EIC."),
  fact(
    "retirement",
    keys.qcdSpouse,
    5000,
    "Stated by Chanda: $5,000 sent by the bank to a charity.",
  ),
  fact(
    "retirement",
    keys.psoPremiumsSpouse,
    3600,
    "Stated by Chanda: health premiums from the plan.",
  ),
  stated(
    keys.formerSpouseSsn,
    "400-00-1042",
    "Stated by Chanda: joint estimated payment with her former spouse.",
  ),
  stated(keys.appliedTo2026EstimatedTax, 1000, "Stated: $1,000 to 2026 estimated tax."),
  stated(keys.thirdPartyDesignee, designee, "Stated: Bwalya Mumba may discuss the return."),
  stated(keys.ipPinTaxpayer, "381204", "IP PIN letter from the IRS, Musenge."),
  stated(keys.ipPinSpouse, "552071", "IP PIN letter from the IRS, Chanda."),
  fact(
    "estimated_payments",
    makeEstimatedTaxPaymentFactKey("2025-q4-joint"),
    estimatedPayment,
    "Stated: the January 2025 payment made with Chanda's former spouse.",
  ),
  fact(
    "other",
    makeRefundDepositFactKey(1),
    refundAccount,
    "Stated: the couple's checking account.",
  ),
  fact("other", RETURN_PREPARER_KEY, preparer, "Stated: their paid preparer."),
];

export const musengeFacts: TaxFactRow[] = [...identity, ...documents, ...answers];
