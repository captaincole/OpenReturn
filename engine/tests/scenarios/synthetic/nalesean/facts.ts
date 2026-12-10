/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Nalesean Torvane runs a licensed cannabis retail store in Sacramento as a
 * sole proprietor. Federal law allows the store no deduction (IRC 280E), so
 * his Schedule C takes only the cost of the cannabis he sold; California
 * allows the expenses of a licensed business, and Schedule CA (540) gives them
 * back. No input documents: the facts are the store's books, his estimated tax
 * confirmations, his 2024 returns and his answers.
 */

import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaCannabisActivityFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaCannabisActivityFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NALESEAN_USER_ID = "nalesean-synthetic";
export const NALESEAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-10T00:00:00Z";
const VERBAL = "Stated by Nalesean, 2026-12-10";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NALESEAN_USER_ID,
  taxYear: NALESEAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "1840 Capitol Avenue", city: "Sacramento", state: "CA", zip: "95811" };

const STORE_ID = "tairen-leaf";
const STORE_KEY = makeBusinessFactKey(STORE_ID);
const ACTIVITY_KEY = makeCaCannabisActivityFactKey(STORE_ID);

/*
 * The store, cash method, with inventory at cost. It sells cannabis, a
 * schedule I substance, so it is subject to IRC 280E: Part III and line 4
 * stay, and no Part II expense is claimed. The expenses are his books'.
 */
const store: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Cannabis retail store",
  code: "453990",
  name: "Tairen Leaf Dispensary",
  address: { street: "915 J Street", city: "Sacramento", state: "CA", zip: "95814" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  subjectToSection280E: true,
  sellsGoods: true,
  costOfGoodsSold: {
    inventoryMethods: ["cost"],
    inventoryChange: false,
    beginningInventory: 60000,
    purchases: 430000,
    endingInventory: 70000,
  },
  grossReceipts: 900000,
  expenses: {
    advertising: 4000,
    insurance: 12000,
    legalAndProfessional: 18000,
    rentOtherProperty: 60000,
    repairs: 5000,
    supplies: 7000,
    taxesAndLicenses: 25000,
    utilities: 9000,
    wages: 150000,
  },
  otherExpenses: [{ description: "Security guard service", amount: 20000 }],
  specifiedService: false,
  w2WagesPaid: 150000,
  qualifiedPropertyUbia: 0,
};

/* FTB 4197's CBIS row: the store holds a DCC Type-10 license; it has no California credit. */
const activity: CaCannabisActivityFactValue = {
  businessKey: STORE_KEY,
  creditsGenerated: 0,
  creditsClaimedUsed: 0,
};

const PAYMENTS: Array<[string, { date: string; amount: number }]> = [
  ["2025-q1", { date: "2025-04-15", amount: 41000 }],
  ["2025-q2", { date: "2025-06-16", amount: 41000 }],
  ["2025-q3", { date: "2025-09-15", amount: 41000 }],
  ["2025-q4", { date: "2026-01-15", amount: 41000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NALESEAN_USER_ID, taxYear: NALESEAN_TAX_YEAR, suffix, value });

export const naleseanFacts: TaxFactRow[] = [
  idFact("name.first", "Nalesean"),
  idFact("name.last", "Torvane"),
  idFact("ssn", "400-00-2805"),
  idFact("dob", "09/03/1981"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Cannabis retailer"),
  idFact("phone", "916-555-0128"),
  fact("self_employment", STORE_KEY, store, `${VERBAL}: the store's books and inventory counts.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: he owns the store; an independent business for California too.`,
  ),
  fact("other", ACTIVITY_KEY, activity, `${VERBAL}: the store holds a DCC Type-10 license.`),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: IRS Direct Pay confirmation.`,
    ),
  ),
  fact(
    "estimated_payments",
    ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied,
    0,
    `${VERBAL}: no 2024 overpayment applied.`,
  ),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 120000, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 400000, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact(
    "estimated_payments",
    CA_PAYMENT_KEYS.estimatedTax,
    13000,
    `${VERBAL}: FTB Web Pay confirmations.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
