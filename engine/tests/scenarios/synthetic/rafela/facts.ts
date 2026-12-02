/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * Schedule K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts); the W-2
 * is its boxes as the form would print them; the repayment, the extension
 * payment and the holding answers are her own.
 */

import {
  CLAIM_OF_RIGHT_KEYS,
  ESTIMATED_TAX_KEYS,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const RAFELA_USER_ID = "rafela-integration";
export const RAFELA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: RAFELA_USER_ID,
  taxYear: RAFELA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const RAFELA = {
  taxpayer: { firstName: "Rafela", lastName: "Dunmarrow", ssn: "400-00-1341" },
  street: "1875 Paseo Verde Parkway",
  city: "Henderson",
  state: "NV",
  zip: "89012",
};

const address = { line1: RAFELA.street, city: RAFELA.city, state: RAFELA.state, zip: RAFELA.zip };

// Rafela's W-2 from a water utility (made up).
const rafelaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Mojave Basin Water Authority",
  employerEin: "00-0001341",
  employerAddress: {
    line1: "100 Lake Mead Parkway",
    city: "Henderson",
    state: "NV",
    zip: "89015",
  },
  employee: {
    firstName: RAFELA.taxpayer.firstName,
    lastName: RAFELA.taxpayer.lastName,
    ssn: RAFELA.taxpayer.ssn,
    address,
  },
  box1: 96000,
  box2: 11800,
  box3: 96000,
  box4: 5952,
  box5: 96000,
  box6: 1392,
};

export const SANDSTONE_ID = "sandstone-ridge-investors";
export const SANDSTONE_EIN = "00-0002439";

/*
 * An investment partnership that holds mutual fund shares; Rafela is a
 * limited partner. A fund kept its long-term gains and paid tax on them, so
 * the partnership received a Form 2439. Box 9a: her share of the undistributed
 * gain. Box 15 code H: her share of the tax the fund paid on it, 21% of the
 * gain. Nothing else.
 */
export const sandstoneK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Sandstone Ridge Investors LP",
  entityEin: SANDSTONE_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: 4,
  lossPercent: 4,
  capitalPercent: 4,
  boxes: [
    { box: "9a", amount: 8400 },
    { box: "15", code: "H", amount: 1764 },
  ],
};

const holding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 60000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: RAFELA_USER_ID, taxYear: RAFELA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-12-02";

export const rafelaFacts: TaxFactRow[] = [
  idFact("name.first", RAFELA.taxpayer.firstName),
  idFact("name.last", RAFELA.taxpayer.lastName),
  idFact("ssn", RAFELA.taxpayer.ssn),
  idFact("dob", "03/22/1986"),
  idFact("address.street", RAFELA.street),
  idFact("address.city", RAFELA.city),
  idFact("address.state", RAFELA.state),
  idFact("address.zip", RAFELA.zip),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "702-555-0139"),
  fact(
    "wages",
    makeW2FactKey("mojave-basin-water"),
    rafelaW2,
    "W-2 from Mojave Basin Water Authority.",
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(SANDSTONE_ID),
    sandstoneK1,
    "Schedule K-1 (Form 1065) for 2025 (docs/01-schedule-k1-sandstone-ridge-investors.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(SANDSTONE_ID), holding, VERBAL),
  /*
   * A $6,500 retention bonus paid in 2024 and in her 2024 wages; she left before
   * the year it required and repaid it in 2025. Her 2024 return showed $10,250
   * of tax; refigured without the bonus, $8,820. The credit gives less tax than
   * a Schedule A deduction: she takes the standard deduction.
   */
  fact("other", CLAIM_OF_RIGHT_KEYS.repaid, 6500, VERBAL),
  fact("other", CLAIM_OF_RIGHT_KEYS.method, "credit", VERBAL),
  fact("other", CLAIM_OF_RIGHT_KEYS.earlierYearTax, 10250, "2024 Form 1040 line 24, her copy."),
  fact(
    "other",
    CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured,
    8820,
    "Her 2024 return refigured without the $6,500 bonus (Pub. 525, Method 2).",
  ),
  fact("estimated_payments", ESTIMATED_TAX_KEYS.extensionPayment, 1200, VERBAL),
];
