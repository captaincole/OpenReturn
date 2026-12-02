/*
 * Made-up taxpayers (README.md): a married couple filing jointly in San
 * Francisco, California, who rent their home. Every name, number and address
 * is invented. No fact here has a document: the W-2s and the 1099-INT are
 * kept as facts only, and the other answers are stated.
 */

import {
  CA_CONTRIBUTION_CATEGORY,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_REFUND_DEPOSIT_CATEGORY,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_AMOUNT_KEYS,
  CA_RETURN_ELECTION_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  makeCaContributionFactKey,
  makeCaRefundDepositFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type CaRentersCreditFactValue,
  type CaThirdPartyDesigneeFactValue,
  type InterestFactValue,
  type PrincipalResidenceFactValue,
  type RefundDepositAccountFactValue,
  type ReturnPreparerFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JARNA_USER_ID = "jarna-synthetic";
export const JARNA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
/* The mailing address: a private mailbox at a mail center. */
const MAILING = { line1: "4410 Mission St", city: "San Francisco", state: "CA", zip: "94112" };
const TAXPAYER = { firstName: "Jarna", lastName: "Teskar", ssn: "400-00-0521" };
const SPOUSE = { firstName: "Bryn", lastName: "Teskar", ssn: "400-00-0522" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JARNA_USER_ID,
  taxYear: JARNA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JARNA_USER_ID, taxYear: JARNA_TAX_YEAR, suffix, value });

const designW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Fogline Design Works",
  employerEin: "12-3456521",
  employerAddress: { line1: "200 Brannan St", city: "San Francisco", state: "CA", zip: "94107" },
  employee: { ...TAXPAYER, address: MAILING },
  box1: 52000,
  box2: 3900,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
  box14: [{ label: "CA SDI", amount: 624 }],
  box15: "CA",
  box16: 52000,
  box17: 2100,
};

const transitW2: W2FactValue = {
  owner: "spouse",
  employerName: "Bayline Transit District",
  employerEin: "12-3456522",
  employerAddress: { line1: "1 Embarcadero Plz", city: "San Francisco", state: "CA", zip: "94111" },
  employee: { ...SPOUSE, address: MAILING },
  box1: 38000,
  box2: 2300,
  box3: 38000,
  box4: 2356,
  box5: 38000,
  box6: 551,
  box14: [{ label: "CA SDI", amount: 456 }],
  box15: "CA",
  box16: 38000,
  box17: 1300,
};

const savings: InterestFactValue = { payerName: "Harbor Point Savings", box1: 1800 };

/* They rented their flat all year; no one claimed the homeowner's exemption. */
const rentersRecord: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

const residence: PrincipalResidenceFactValue = {
  street: "88 Lark Ln",
  apt: "5",
  city: "San Francisco",
  state: "CA",
  zip: "94110",
};

/* $500 to checking (line 116), the rest to savings (line 117). */
const checking: RefundDepositAccountFactValue = {
  routingNumber: "111222333",
  accountNumber: "5521-0098",
  accountType: "checking",
  amount: 500,
};
const savingsAccount: RefundDepositAccountFactValue = {
  routingNumber: "222333444",
  accountNumber: "7730-4412",
  accountType: "savings",
};

const preparer: ReturnPreparerFactValue = {
  name: "Lorin Haddix",
  ptin: "P01234521",
  phone: "415-555-0142",
  firmName: "Haddix Tax Studio",
  firmAddress: "900 Valencia St, San Francisco, CA 94110",
  firmEin: "12-3456599",
};

const designee: CaThirdPartyDesigneeFactValue = {
  authorized: true,
  name: "Lorin Haddix",
  phone: "415-555-0142",
};

const identity = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/09/1991"),
  idFact("address.street", MAILING.line1),
  idFact("address.city", MAILING.city),
  idFact("address.state", MAILING.state),
  idFact("address.zip", MAILING.zip),
  idFact("address.county", "San Francisco"),
  idFact("occupation", "Graphic designer"),
  idFact("phone", "415-555-0130"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.occupation, "Train operator", "Verbal: spouse's occupation."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Verbal: spouse's SSN."),
  fact("identity", SPOUSE_KEYS.dob, "10/27/1988", "Verbal: spouse's date of birth."),
  fact("identity", RETURN_HEADER_KEYS.spouseSuffix, "JR", "Verbal: Bryn is a junior."),
  fact(
    "identity",
    RETURN_HEADER_KEYS.priorLastName,
    "Malari",
    "Verbal: Jarna filed her 2024 return as Malari.",
  ),
  fact(
    "identity",
    RETURN_HEADER_KEYS.additionalAddressInformation,
    "C/O MISSION MAIL CENTER",
    "Verbal: mail goes to the mail center.",
  ),
  fact("identity", RETURN_HEADER_KEYS.privateMailbox, "212", "Verbal: PMB 212."),
  fact("identity", RETURN_HEADER_KEYS.principalResidence, residence, "Verbal: the flat they rent."),
];

const documents = [
  fact("wages", makeW2FactKey("fogline-design"), designW2, "W-2 from Fogline Design Works."),
  fact("wages", makeW2FactKey("bayline-transit"), transitW2, "W-2 from Bayline Transit District."),
  fact(
    "investment_income",
    makeInterestFactKey("harbor-point"),
    savings,
    "1099-INT, Harbor Point Savings.",
  ),
];

const california = [
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact(
    "use_tax",
    CA_RETURN_AMOUNT_KEYS.useTaxLookupTable,
    true,
    "Verbal: small online purchases, none over $1,000.",
  ),
  fact(
    "estimated_payments",
    CA_RETURN_AMOUNT_KEYS.withholding592B,
    126,
    "Form 592-B from Harbor Point Savings: backup withholding.",
  ),
  fact(
    "estimated_payments",
    CA_RETURN_AMOUNT_KEYS.appliedTo2026EstimatedTax,
    200,
    "Verbal: apply $200 to 2026 estimated tax.",
  ),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "Verbal: no one can claim her."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, false, "Verbal: no one can claim him."),
  fact("other", CA_RENTERS_CREDIT_KEY, rentersRecord, "Verbal: the qualification record."),
  fact(CA_CONTRIBUTION_CATEGORY, makeCaContributionFactKey(405), 25, "Verbal: code 405."),
  fact(CA_CONTRIBUTION_CATEGORY, makeCaContributionFactKey(423), 195, "Verbal: a parks pass."),
  fact(CA_CONTRIBUTION_CATEGORY, makeCaContributionFactKey(439), 10, "Verbal: code 439."),
  fact(CA_REFUND_DEPOSIT_CATEGORY, makeCaRefundDepositFactKey(1), checking, "Verbal: checking."),
  fact(
    CA_REFUND_DEPOSIT_CATEGORY,
    makeCaRefundDepositFactKey(2),
    savingsAccount,
    "Verbal: savings.",
  ),
  fact("other", CA_RETURN_ELECTION_KEYS.voterInformation, true, "Verbal: wants voter info."),
  fact("other", CA_RETURN_ELECTION_KEYS.healthCoverageInformation, true, "Verbal: yes."),
  fact("other", CA_RETURN_ELECTION_KEYS.organDonorTaxpayer, true, "Verbal: Jarna enrolls."),
  fact("other", CA_RETURN_ELECTION_KEYS.organDonorSpouse, true, "Verbal: Bryn enrolls."),
  fact("other", CA_RETURN_ELECTION_KEYS.thirdPartyDesignee, designee, "Verbal: their preparer."),
  fact("other", RETURN_PREPARER_KEY, preparer, "Verbal: paid preparer's details."),
];

export const jarnaFacts: TaxFactRow[] = [...identity, ...documents, ...california];
