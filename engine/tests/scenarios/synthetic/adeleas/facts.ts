/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents have PDFs: the W-2, the 1099-INT, the 1099-DIV, the 1099-R
 * and the Schedule K-1 (Form 1041) are the boxes as the documents would print
 * them. The rest are the couple's answers: the section 6013(g) election, and
 * that they apply it for the net investment income tax.
 */

import {
  NET_INVESTMENT_INCOME_KEYS,
  SPOUSE_KEYS,
  makeDividendFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makeRetirementDistributionFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  type DividendFactValue,
  type InterestFactValue,
  type K1HoldingFactValue,
  type RetirementDistributionFactValue,
  type TrustK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ADELEAS_USER_ID = "adeleas-integration";
export const ADELEAS_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ADELEAS_USER_ID,
  taxYear: ADELEAS_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ADELEAS = {
  taxpayer: { firstName: "Adeleas", lastName: "Mardell", ssn: "400-00-5201" },
  spouse: { firstName: "Henrik", lastName: "Mardell", ssn: "400-00-5202" },
  street: "4120 Fremont Avenue North",
  city: "Seattle",
  state: "WA",
  zip: "98103",
};

const address = {
  line1: ADELEAS.street,
  city: ADELEAS.city,
  state: ADELEAS.state,
  zip: ADELEAS.zip,
};

/* Adeleas's W-2. Box 6 holds the 1.45% and the 0.9% withheld on wages over $200,000. */
const adeleasW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pike Street Cartography Inc.",
  employerEin: "00-0005201",
  employerAddress: { line1: "1500 Western Avenue", city: "Seattle", state: "WA", zip: "98101" },
  employee: {
    firstName: ADELEAS.taxpayer.firstName,
    lastName: ADELEAS.taxpayer.lastName,
    ssn: ADELEAS.taxpayer.ssn,
    address,
  },
  box1: 262000,
  box2: 52000,
  box3: 176100,
  box4: 10918.2,
  box5: 262000,
  box6: 4357,
};

const bankInterest: InterestFactValue = {
  payerName: "Elliott Bay Savings Bank",
  payerTin: "00-0005203",
  box1: 12000,
};

const fundDividends: DividendFactValue = {
  payerName: "Rainier Index Funds",
  payerTin: "00-0005204",
  box1a: 18000,
  box1b: 15000,
  box2a: 6000,
};

/*
 * A deferred annuity bought from an insurance company, paying out since
 * January 2025: box 7 code 7 (a normal distribution) with code D (a
 * nonqualified annuity that may be subject to the NIIT). Box 2a is the part
 * over the exclusion ratio.
 */
const ANNUITY_PAYER = "puget-mutual-life";
const ANNUITY_ID = "r-1";
const annuity: RetirementDistributionFactValue = {
  payerName: "Puget Mutual Life Insurance Company",
  payerTin: "00-0005205",
  owner: "taxpayer",
  box1: 24000,
  box2a: 9000,
  box5: 15000,
  box7: "7D",
  box7IraSepSimple: false,
};

/*
 * A family trust: box 1 interest, and box 14 code H, the beneficiary's
 * adjustment for net investment income (irs-1041k1-inst-2025::sec::box-14-other-information::b03).
 */
const TRUST_ID = "olver-family-trust";
const trustK1: TrustK1FactValue = {
  form: "1041",
  entityName: "Olver Family Trust",
  entityEin: "00-0005206",
  finalK1: false,
  amendedK1: false,
  isEstate: false,
  boxes: [
    { box: "1", amount: 2000 },
    { box: "14", code: "H", amount: 1500 },
  ],
};

const trustHolding: K1HoldingFactValue = { owner: "taxpayer" };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ADELEAS_USER_ID, taxYear: ADELEAS_TAX_YEAR, suffix, value });

export const adeleasFacts: TaxFactRow[] = [
  idFact("name.first", ADELEAS.taxpayer.firstName),
  idFact("name.last", ADELEAS.taxpayer.lastName),
  idFact("ssn", ADELEAS.taxpayer.ssn),
  idFact("dob", "05/14/1959"),
  idFact("address.street", ADELEAS.street),
  idFact("address.city", ADELEAS.city),
  idFact("address.state", ADELEAS.state),
  idFact("address.zip", ADELEAS.zip),
  idFact("occupation", "Cartographer"),
  idFact("phone", "206-555-0152"),
  fact("identity", SPOUSE_KEYS.firstName, ADELEAS.spouse.firstName, VERBAL),
  fact("identity", SPOUSE_KEYS.lastName, ADELEAS.spouse.lastName, VERBAL),
  fact("identity", SPOUSE_KEYS.occupation, "Boat builder", VERBAL),
  fact("identity", SPOUSE_KEYS.ssn, ADELEAS.spouse.ssn, VERBAL),
  fact("identity", SPOUSE_KEYS.dob, "08/02/1963", VERBAL),
  fact(
    "wages",
    makeW2FactKey("pike-street-cartography"),
    adeleasW2,
    "W-2 from Pike Street Cartography Inc.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("elliott-bay-savings"),
    bankInterest,
    "1099-INT from Elliott Bay Savings Bank.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("rainier-index-funds"),
    fundDividends,
    "1099-DIV from Rainier Index Funds.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey(ANNUITY_PAYER, ANNUITY_ID),
    annuity,
    "1099-R from Puget Mutual Life Insurance Company.",
  ),
  fact(
    "k1",
    makeTrustK1FactKey(TRUST_ID),
    trustK1,
    "Schedule K-1 (Form 1041) from the Olver Family Trust.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(TRUST_ID),
    trustHolding,
    `${VERBAL}: Adeleas is the beneficiary.`,
  ),
  fact(
    "filing_status",
    NET_INVESTMENT_INCOME_KEYS.nonresidentSpouseElection,
    "section_6013g",
    `${VERBAL}: Henrik, a citizen of Norway, moved to Seattle in October 2025 and was a nonresident alien all year; the couple elect to file jointly under section 6013(g).`,
  ),
  fact(
    "filing_status",
    NET_INVESTMENT_INCOME_KEYS.jointElectionAppliedForNiit,
    true,
    `${VERBAL}: they also apply the election for the net investment income tax.`,
  ),
];
