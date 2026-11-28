/*
 * Made-up taxpayers (README.md): a married couple filing jointly in
 * Sacramento, California, with two children. She has a W-2; he is retired
 * with a pension. They rent their home and file Form 540 2EZ. Every name,
 * number and address is invented. No document has a PDF: the W-2 and the
 * 1099s are forms Cade already reads, and the rest are stated answers.
 */

import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RETURN_ELECTION_KEYS,
  SPOUSE_KEYS,
  makeCaContributionFactKey,
  makeCaRefundDepositFactKey,
  makeDependentFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type CaRentersCreditFactValue,
  type CaThirdPartyDesigneeFactValue,
  type DependentFactValue,
  type DividendFactValue,
  type InterestFactValue,
  type RefundDepositAccountFactValue,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ADELORNA_USER_ID = "adelorna-synthetic";
export const ADELORNA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "4127 Larkspur Ct", apt: "B", city: "Sacramento", state: "CA", zip: "95822" };
const TAXPAYER = { firstName: "Adelorna", lastName: "Tolvane", ssn: "400-00-0521" };
const SPOUSE = { firstName: "Bram", lastName: "Tolvane", ssn: "400-00-0522" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ADELORNA_USER_ID,
  taxYear: ADELORNA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ADELORNA_USER_ID, taxYear: ADELORNA_TAX_YEAR, suffix, value });

/* Adelorna's W-2: a school district's office manager, all California wages. */
const districtW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pocket Unified School District",
  employerEin: "12-3456791",
  employerAddress: { line1: "700 Freeport Blvd", city: "Sacramento", state: "CA", zip: "95822" },
  employee: {
    ...TAXPAYER,
    address: { line1: HOME.line1, city: HOME.city, state: HOME.state, zip: HOME.zip },
  },
  box1: 70400,
  box2: 5100,
  box3: 70400,
  box4: 4364.8,
  box5: 70400,
  box6: 1020.8,
  box14: [{ label: "CA SDI", amount: 844.8 }],
  box15: "CA",
  box16: 70400,
  box17: 1450,
};

/* Bram's pension from a state retirement plan: fully taxable, normal distribution. */
const pension: RetirementDistributionFactValue = {
  payerName: "Golden State Teachers Retirement Fund",
  payerTin: "12-3456792",
  owner: "spouse",
  box1: 14000,
  box2a: 14000,
  box4: 1400,
  box7: "7",
  box7IraSepSimple: false,
  box14: 300,
  box15: "CA",
  box16: 14000,
};

/* Box 3 (U.S. savings bonds) is federal income only: Form 540 2EZ line 10 leaves it out. */
const creditUnion: InterestFactValue = {
  payerName: "Delta River Credit Union",
  box1: 385.5,
  box3: 120,
};

const fund: DividendFactValue = {
  payerName: "Sutter Index Funds",
  box1a: 640.25,
  box1b: 400,
  box2a: 410,
} as DividendFactValue;

const child = (
  firstName: string,
  ssn: string,
  relationship: string,
  dob: string,
): DependentFactValue => ({
  firstName,
  lastName: TAXPAYER.lastName,
  ssn,
  relationship,
  dob,
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
});

/* They rented their apartment all year; no one claimed the homeowner's exemption. */
const rentersRecord: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

const checking: RefundDepositAccountFactValue = {
  routingNumber: "121000358",
  accountNumber: "40017723",
  accountType: "checking",
  amount: 500,
};
const savings: RefundDepositAccountFactValue = {
  routingNumber: "121000358",
  accountNumber: "40017731",
  accountType: "savings",
};

const designee: CaThirdPartyDesigneeFactValue = {
  authorized: true,
  name: "Liandrin Okafor",
  phone: "916-555-0184",
};

const identity = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "08/03/1982"),
  idFact("address.street", HOME.line1),
  idFact("address.apt", HOME.apt),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Office manager"),
  idFact("phone", "916-555-0142"),
  idFact("email", "adelorna.tolvane@example.com"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.occupation, "Retired teacher", "Verbal: spouse's occupation."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Verbal: spouse's SSN."),
  fact(
    "identity",
    SPOUSE_KEYS.dob,
    "05/14/1958",
    "Verbal: spouse's date of birth (67 at year end).",
  ),
];

const documents = [
  fact(
    "wages",
    makeW2FactKey("pocket-unified"),
    districtW2,
    "W-2 from Pocket Unified School District.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("golden-state-trf", "pension"),
    pension,
    "1099-R from Golden State Teachers Retirement Fund.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("delta-river-cu"),
    creditUnion,
    "1099-INT, Delta River CU.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("sutter-index"),
    fund,
    "1099-DIV, Sutter Index Funds.",
  ),
  fact(
    "dependents",
    makeDependentFactKey("mira-tolvane"),
    child("Mira", "400-00-0523", "Daughter", "04/22/2014"),
    "Verbal: daughter, lived at home all year.",
  ),
  fact(
    "dependents",
    makeDependentFactKey("oren-tolvane"),
    child("Oren", "400-00-0524", "Son", "10/09/2017"),
    "Verbal: son, lived at home all year.",
  ),
];

const answers = [
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact(
    "use_tax",
    "use_tax.owed_amount",
    14,
    "Verbal: Estimated Use Tax Lookup Table, no item of $1,000 or more.",
  ),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "Verbal: no one can claim her."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, false, "Verbal: no one can claim him."),
  fact(
    "other",
    CA_RENTERS_CREDIT_KEY,
    rentersRecord,
    "Verbal: the Renter's Credit Qualification Record.",
  ),
  fact("other", makeCaContributionFactKey(405), 20, "Verbal: breast cancer research fund."),
  fact("other", makeCaContributionFactKey(423), 195, "Verbal: a State Parks annual pass."),
  fact("other", makeCaRefundDepositFactKey(1), checking, "Verbal: $500 to checking."),
  fact("other", makeCaRefundDepositFactKey(2), savings, "Verbal: the rest to savings."),
  fact("other", CA_RETURN_ELECTION_KEYS.voterInformation, true, "Verbal: wants voter information."),
  fact("other", CA_RETURN_ELECTION_KEYS.healthCoverageInformation, false, "Verbal: no."),
  fact("other", CA_RETURN_ELECTION_KEYS.organDonorTaxpayer, true, "Verbal: Adelorna enrolls."),
  fact("other", CA_RETURN_ELECTION_KEYS.organDonorSpouse, true, "Verbal: Bram enrolls."),
  fact(
    "other",
    CA_RETURN_ELECTION_KEYS.thirdPartyDesignee,
    designee,
    "Verbal: their niece may call.",
  ),
];

export const adelornaFacts: TaxFactRow[] = [...identity, ...documents, ...answers];
