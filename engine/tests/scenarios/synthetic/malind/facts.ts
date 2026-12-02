/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the two W-2s would print them, the
 * prize and the Form 592-B as she states them, and her answers.
 */

import {
  CA_CONTRIBUTION_CATEGORY,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HOUSEHOLD_CREDITS_CATEGORY,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_REFUND_DEPOSIT_CATEGORY,
  CA_RENTERS_CREDIT_KEY,
  CA_RESIDENCY_FACT_KEYS,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  OTHER_INCOME_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  caCaliforniaAmountKey,
  makeCaContributionFactKey,
  makeCaRefundDepositFactKey,
  makeW2FactKey,
  type CaHouseholdCreditsFactValue,
  type CaRentersCreditFactValue,
  type CaResidencyFactValue,
  type CaThirdPartyDesigneeFactValue,
  type RefundDepositAccountFactValue,
  type ReturnPreparerFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MALIND_USER_ID = "malind-integration";
export const MALIND_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MALIND_USER_ID,
  taxYear: MALIND_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MALIND = {
  firstName: "Malind",
  lastName: "Orvessa",
  ssn: "400-00-5640",
  street: "1430 Pinecrest Avenue",
  city: "Medford",
  state: "OR",
  zip: "97504",
};

const address = { line1: MALIND.street, city: MALIND.city, state: MALIND.state, zip: MALIND.zip };
const employee = {
  firstName: MALIND.firstName,
  lastName: MALIND.lastName,
  ssn: MALIND.ssn,
  address,
};

/* January to August, while she lived in Fresno: the California employer. */
const fresnoW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Valley Orchard Cooperative",
  employerEin: "00-0005640",
  employerAddress: { line1: "2600 Tulare Street", city: "Fresno", state: "CA", zip: "93721" },
  employee,
  box1: 30000,
  box2: 2100,
  box3: 30000,
  box4: 1860,
  box5: 30000,
  box6: 435,
  box15: "CA",
  box16: 30000,
  box17: 600,
};

/* September to December, in Medford: an Oregon employer; Oregon's wages and tax. */
const medfordW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Rogue Basin Library District",
  employerEin: "00-0005641",
  employerAddress: {
    line1: "205 South Central Avenue",
    city: "Medford",
    state: "OR",
    zip: "97501",
  },
  employee,
  box1: 14000,
  box2: 900,
  box3: 14000,
  box4: 868,
  box5: 14000,
  box6: 203,
  box15: "OR",
  box16: 14000,
  box17: 700,
};

/* Part I: a Fresno resident until August 31, then Medford, Oregon for good. */
const residency: CaResidencyFactValue = {
  residency: "part_year_resident",
  domicileState: "OR",
  becameNonresident: { state: "OR", date: "08/31/2025" },
  daysInCalifornia: 246,
  ownedCaliforniaProperty: false,
};

/*
 * Her son lived with her 180 days of 2025 under the custody order of her 2023
 * divorce; she paid over half the cost of that home. She was a head of
 * household in 2024 for her mother, who died in November 2024.
 */
const household: CaHouseholdCreditsFactValue = {
  jointCustodyHeadOfHousehold: true,
  seniorHeadOfHousehold: true,
};

/* She rented a Fresno apartment January to August: 8 full months as a resident. */
const rentersRecord: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
  californiaResidentRentalMonths: 8,
};

/* $300 to checking (line 126), the rest to savings (line 127). */
const checking: RefundDepositAccountFactValue = {
  routingNumber: "123006800",
  accountNumber: "4410-2287",
  accountType: "checking",
  amount: 300,
};
const savings: RefundDepositAccountFactValue = {
  routingNumber: "123006800",
  accountNumber: "4410-9913",
  accountType: "savings",
};

const preparer: ReturnPreparerFactValue = {
  name: "Teodor Vashkell",
  ptin: "P00564001",
  phone: "541-555-0187",
  firmName: "Siskiyou Ledger Services",
  firmAddress: "77 Bear Creek Road, Medford, OR 97504",
  firmEin: "00-0005642",
};

const designee: CaThirdPartyDesigneeFactValue = {
  authorized: true,
  name: "Teodor Vashkell",
  phone: "541-555-0187",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MALIND_USER_ID, taxYear: MALIND_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-12-02";

const identity: TaxFactRow[] = [
  idFact("name.first", MALIND.firstName),
  idFact("name.last", MALIND.lastName),
  idFact("ssn", MALIND.ssn),
  idFact("dob", "03/05/1959"),
  idFact("address.street", MALIND.street),
  idFact("address.city", MALIND.city),
  idFact("address.state", MALIND.state),
  idFact("address.zip", MALIND.zip),
  idFact("occupation", "Library assistant"),
  idFact("phone", "541-555-0163"),
  idFact("email", "malind.orvessa@example.com"),
  fact(
    "identity",
    RETURN_HEADER_KEYS.priorLastName,
    "Dasket",
    `${VERBAL}: she filed her 2024 return under her married name.`,
  ),
  fact("identity", RETURN_HEADER_KEYS.privateMailbox, "118", `${VERBAL}: PMB 118.`),
  fact(
    "identity",
    CA_RESIDENCY_FACT_KEYS.taxpayer,
    residency,
    `${VERBAL}: the move and the dates.`,
  ),
];

const documents: TaxFactRow[] = [
  fact("wages", makeW2FactKey("valley-orchard"), fresnoW2, "W-2 from Valley Orchard Cooperative."),
  fact("wages", makeW2FactKey("rogue-basin"), medfordW2, "W-2 from Rogue Basin Library District."),
  fact(
    "other",
    OTHER_INCOME_KEYS.prizesAndAwards,
    1500,
    `${VERBAL}: first prize at the Fresno County Fair baking contest in October (1099-MISC box 3).`,
  ),
  fact(
    "other",
    CA_RETURN_AMOUNT_KEYS.withholding592B,
    105,
    "Form 592-B from the Fresno County Fair: 7% withheld on a nonresident's prize.",
  ),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: employer coverage all year.`,
  ),
];

const california: TaxFactRow[] = [
  /* Column E: what she earned as a resident, and the prize from a contest in California. */
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("1a"),
    30000,
    `${VERBAL}: all of the Valley Orchard wages, none of the Oregon wages.`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("b8i"),
    1500,
    `${VERBAL}: a prize from a contest held in California.`,
  ),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, `${VERBAL}: no one can claim her.`),
  fact(
    CA_HOUSEHOLD_CREDITS_CATEGORY,
    CA_HOUSEHOLD_CREDITS_KEY,
    household,
    `${VERBAL}: joint custody of her son; head of household in 2024 for her mother.`,
  ),
  fact("other", CA_RENTERS_CREDIT_KEY, rentersRecord, `${VERBAL}: the renter's credit record.`),
  fact(
    "other",
    CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax,
    100,
    `${VERBAL}: apply $100 to 2026 estimated tax.`,
  ),
  fact(CA_CONTRIBUTION_CATEGORY, makeCaContributionFactKey(400), 150, `${VERBAL}: code 400.`),
  fact(CA_CONTRIBUTION_CATEGORY, makeCaContributionFactKey(401), 25, `${VERBAL}: code 401.`),
  fact(CA_REFUND_DEPOSIT_CATEGORY, makeCaRefundDepositFactKey(1), checking, `${VERBAL}: checking.`),
  fact(CA_REFUND_DEPOSIT_CATEGORY, makeCaRefundDepositFactKey(2), savings, `${VERBAL}: savings.`),
  fact("other", CA_RETURN_ELECTION_KEYS.healthCoverageInformation, false, `${VERBAL}: no.`),
  fact("other", CA_RETURN_ELECTION_KEYS.thirdPartyDesignee, designee, `${VERBAL}: her preparer.`),
  fact("other", RETURN_PREPARER_KEY, preparer, `${VERBAL}: the paid preparer's details.`),
];

export const malindFacts: TaxFactRow[] = [...identity, ...documents, ...california];
