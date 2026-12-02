/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * wholesale business and the spirits it bought are what Chel states from the
 * business's books and the bottlers' invoices; no official form holds them.
 * The Schedule K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts).
 */

import {
  makeBusinessFactKey,
  makeDistilledSpiritsFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type DistilledSpiritsFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const CHEL_USER_ID = "chel-synthetic";
export const CHEL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-27T00:00:00Z";
const VERBAL = "Verbal, 2026-11-27";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: CHEL_USER_ID,
  taxYear: CHEL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const CHEL = {
  firstName: "Chel",
  lastName: "Marrowby",
  ssn: "400-00-8906",
  street: "2207 Kenwood Avenue",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

export const WHOLESALE_ID = "marrowby-spirits";
export const WHOLESALE_KEY = makeBusinessFactKey(WHOLESALE_ID);

/*
 * Her wholesale business (Schedule C), with a federal wholesaler's basic
 * permit. A small business taxpayer that keeps no inventory: the spirits it
 * buys are nonincidental supplies (line 22), as the Schedule C instructions
 * allow (irs-1040sc-inst-2025::sec::part-iii::b01), so Part III is empty.
 */
export const wholesale: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Wholesale distribution of distilled spirits",
  code: "424800",
  name: "Marrowby Spirits Distributing",
  address: { street: "6100 Burleson Road", city: "Austin", state: "TX", zip: "78744" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 2350000,
  expenses: {
    insurance: 22000,
    rentOtherProperty: 96000,
    // Line 22: the spirits bought from the bottlers in 2025.
    supplies: 1780000,
    taxesAndLicenses: 31000,
    utilities: 18000,
    wages: 210000,
  },
  specifiedService: false,
  w2WagesPaid: 210000,
  qualifiedPropertyUbia: 0,
};

export const SPIRITS_KEY = makeDistilledSpiritsFactKey("wholesale-2025");

/*
 * Form 8906 line 1: the spirits bottled in the United States that the business
 * bought in 2025 directly from the bottlers, from their invoices.
 */
export const spirits: DistilledSpiritsFactValue = {
  businessKey: WHOLESALE_KEY,
  claimant: "eligible_wholesaler",
  lots: [
    // Twelve 80-proof 750-milliliter bottles a case.
    { description: "Vodka and gin, standard cases", standardCases: 18000 },
    // 1,200 liters / 9 = 133.333; × 100/80 = 166.667 cases.
    {
      description: "Bourbon, 1-liter bottles, 100 proof",
      bottles: 1200,
      bottleMilliliters: 1000,
      proof: 100,
    },
    // The instructions' example: 45 liters / 9 = 5; × 150/80 = 9.375 cases.
    {
      description: "Rum, 500-milliliter bottles, 150 proof",
      bottles: 90,
      bottleMilliliters: 500,
      proof: 150,
    },
  ],
};

export const PARTNERSHIP_ID = "pecos-spirits";
export const PARTNERSHIP_EIN = "74-5518906";

/*
 * The wholesale partnership in West Texas she helps run. Its only K-1 item is
 * box 15 code AL, her share of the distilled spirits credit of its own cases.
 */
export const partnershipK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Pecos Spirits Wholesale LLC",
  entityEin: PARTNERSHIP_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 15,
  lossPercent: 15,
  capitalPercent: 15,
  boxes: [{ box: "15", code: "AL", amount: 840 }],
};

const partnershipHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 45000,
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 11500 }],
  ["2025-06", { date: "2025-06-16", amount: 11500 }],
  ["2025-09", { date: "2025-09-15", amount: 11500 }],
  ["2026-01", { date: "2026-01-15", amount: 11500 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: CHEL_USER_ID, taxYear: CHEL_TAX_YEAR, suffix, value });

export const chelFacts: TaxFactRow[] = [
  idFact("name.first", CHEL.firstName),
  idFact("name.last", CHEL.lastName),
  idFact("ssn", CHEL.ssn),
  idFact("dob", "03/08/1977"),
  idFact("address.street", CHEL.street),
  idFact("address.city", CHEL.city),
  idFact("address.state", CHEL.state),
  idFact("address.zip", CHEL.zip),
  idFact("occupation", "Spirits wholesaler"),
  idFact("phone", "512-555-0179"),
  fact("self_employment", WHOLESALE_KEY, wholesale, `${VERBAL}: the business's books and payroll.`),
  fact("self_employment", SPIRITS_KEY, spirits, `${VERBAL}: the bottlers' invoices for 2025.`),
  fact(
    "k1",
    makePartnershipK1FactKey(PARTNERSHIP_ID),
    partnershipK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-pecos-spirits-wholesale.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(PARTNERSHIP_ID), partnershipHolding, VERBAL),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
