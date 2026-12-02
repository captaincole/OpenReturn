/*
 * Made-up taxpayers (README.md): a married couple filing jointly, full-year
 * California residents in Carmichael, with no children. Both have W-2s and
 * one has bank interest. They file an AMENDED Form 540 2EZ, prepared by a paid
 * preparer, with every header answer the form has a box for: suffixes, an
 * in-care-of line, a private mailbox, a prior last name, and a residence apart
 * from the mailing address. Every name, number and address is invented. No
 * document has a PDF: the W-2s and the 1099-INT are forms Cade already reads,
 * and the rest are stated answers.
 */

import {
  CA_AMENDED_RETURN_KEY,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_RENTERS_CREDIT_KEY,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  makeCaRefundDepositFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type CaAmendedReturnFactValue,
  type CaRentersCreditFactValue,
  type InterestFactValue,
  type PrincipalResidenceFactValue,
  type RefundDepositAccountFactValue,
  type ReturnPreparerFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MEZAR_USER_ID = "mezar-synthetic";
export const MEZAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";
/* The mailing address: a mail center with a private mailbox. */
const MAILING = { line1: "2550 Fair Oaks Blvd", city: "Sacramento", state: "CA", zip: "95825" };
const TAXPAYER = { firstName: "Mezar", lastName: "Tavreen", ssn: "400-00-0611" };
const SPOUSE = { firstName: "Jorin", lastName: "Tavreen", ssn: "400-00-0612" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MEZAR_USER_ID,
  taxYear: MEZAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MEZAR_USER_ID, taxYear: MEZAR_TAX_YEAR, suffix, value });

/* Mezar: a civil engineer at a water district. */
const mezarW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "American River Water District",
  employerEin: "12-3456801",
  employerAddress: { line1: "900 I St", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: MAILING },
  box1: 86400,
  box2: 7900,
  box3: 86400,
  box4: 5356.8,
  box5: 86400,
  box6: 1252.8,
  box15: "CA",
  box16: 86400,
  box17: 3120,
};

/* Jorin: a dental hygienist. */
const jorinW2: W2FactValue = {
  owner: "spouse",
  employerName: "Arden Park Family Dental",
  employerEin: "12-3456802",
  employerAddress: { line1: "3301 Arden Way", city: "Sacramento", state: "CA", zip: "95825" },
  employee: { ...SPOUSE, address: MAILING },
  box1: 44250,
  box2: 2600,
  box3: 44250,
  box4: 2743.5,
  box5: 44250,
  box6: 641.63,
  box15: "CA",
  box16: 44250,
  box17: 1185,
};

const bank: InterestFactValue = { payerName: "Capitol Valley Bank", box1: 712.6 };

/* They own their home: no rent, so no renter's credit. */
const rentersRecord: CaRentersCreditFactValue = { paidRentHalfYear: false };

/* The principal residence, apart from the mailing address (the mail center). */
const residence: PrincipalResidenceFactValue = {
  street: "71 Willowcrest Way",
  city: "Carmichael",
  state: "CA",
  zip: "95608",
};

const checking: RefundDepositAccountFactValue = {
  routingNumber: "121000358",
  accountNumber: "52008814",
  accountType: "checking",
};

const preparer: ReturnPreparerFactValue = {
  name: "Gareth Holloway",
  ptin: "P01234567",
  phone: "(916) 555-0177",
  firmName: "Holloway Tax Practice",
  firmAddress: "1200 J St, Sacramento, CA 95814",
  firmEin: "12-3456803",
};

/*
 * The original return, filed in March 2026, left out Jorin's California
 * withholding ($1,185): it showed $973 owed ($4,093 of tax and use tax less
 * $3,120 withheld), which they paid with it. This return is the amended one.
 */
const original: CaAmendedReturnFactValue = {
  originalRefund: 0,
  paidWithOriginalReturn: 973,
  reasons: ["error_on_original_return"],
  explanation:
    "The original return left out the California tax withheld on Jorin Tavreen's W-2 from Arden Park Family Dental (box 17, $1,185). Line 22 is corrected; a copy of the W-2 is attached.",
};

const identity = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "02/17/1984"),
  idFact("address.street", MAILING.line1),
  idFact("address.city", MAILING.city),
  idFact("address.state", MAILING.state),
  idFact("address.zip", MAILING.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "916-555-0163"),
  idFact("email", "mezar.tavreen@example.com"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Verbal: spouse's name."),
  fact("identity", SPOUSE_KEYS.occupation, "Dental hygienist", "Verbal: spouse's occupation."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Verbal: spouse's SSN."),
  fact("identity", SPOUSE_KEYS.dob, "09/30/1987", "Verbal: spouse's date of birth."),
];

const headerAnswers = [
  fact("identity", RETURN_HEADER_KEYS.suffix, "JR", "Verbal: Mezar is a junior."),
  fact("identity", RETURN_HEADER_KEYS.spouseSuffix, "III", "Verbal: Jorin is the third."),
  fact(
    "identity",
    RETURN_HEADER_KEYS.priorLastName,
    "Dahl-Tavreen",
    "Verbal: Mezar filed his 2024 return as Mezar Dahl-Tavreen.",
  ),
  fact(
    "identity",
    RETURN_HEADER_KEYS.spousePriorLastName,
    "Albar",
    "Verbal: Jorin filed his 2024 return as Jorin Albar III.",
  ),
  fact(
    "identity",
    RETURN_HEADER_KEYS.additionalAddressInformation,
    "C/O Riverbend Mail Center",
    "Verbal: the mail center's in-care-of line.",
  ),
  fact("identity", RETURN_HEADER_KEYS.privateMailbox, "318", "Verbal: PMB 318."),
  fact(
    "identity",
    RETURN_HEADER_KEYS.principalResidence,
    residence,
    "Verbal: they live in Carmichael; mail goes to the mail center.",
  ),
];

const documents = [
  fact("wages", makeW2FactKey("american-river-wd"), mezarW2, "W-2, American River WD."),
  fact("wages", makeW2FactKey("arden-park-dental"), jorinW2, "W-2, Arden Park Family Dental."),
  fact("investment_income", makeInterestFactKey("capitol-valley"), bank, "1099-INT, CVB."),
];

const answers = [
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan."),
  fact("use_tax", "use_tax.owed_amount", 31, "Verbal: Use Tax Worksheet, online furniture."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "Verbal: no one can claim him."),
  fact("other", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, false, "Verbal: no one can claim him."),
  fact("other", CA_RENTERS_CREDIT_KEY, rentersRecord, "Verbal: they own their home."),
  fact("other", makeCaRefundDepositFactKey(1), checking, "Verbal: the refund to checking."),
  fact("other", RETURN_PREPARER_KEY, preparer, "Preparer's block, Holloway Tax Practice."),
  fact("other", CA_AMENDED_RETURN_KEY, original, "Verbal: the original 2025 Form 540 2EZ."),
];

export const mezarFacts: TaxFactRow[] = [...identity, ...headerAnswers, ...documents, ...answers];
