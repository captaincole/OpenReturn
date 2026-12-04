/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * business and the purchase are what Norine states from her books and the
 * asset purchase agreement; no official form holds them.
 */

import {
  makeAssetAcquisitionFactKey,
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  type AssetAcquisitionFactValue,
  type BusinessFactValue,
  type DatedAmountFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NORINE_USER_ID = "norine-synthetic";
export const NORINE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NORINE_USER_ID,
  taxYear: NORINE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NORINE = {
  firstName: "Norine",
  lastName: "Halloway",
  ssn: "400-00-8594",
  street: "2214 West Riverbend Avenue",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

export const LEDGER_ID = "halloway-ledger";
export const LEDGER_KEY = makeBusinessFactKey(LEDGER_ID);

/* The bookkeeping practice she bought on April 1, 2025 and ran for the rest of the year (Schedule C). */
export const ledger: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Bookkeeping services",
  code: "541219",
  name: "Halloway Ledger Services",
  address: { street: "418 North Monroe Street", city: "Spokane", state: "WA", zip: "99201" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 210000,
  expenses: {
    contractLabor: 30000,
    insurance: 2400,
    legalAndProfessional: 4500,
    office: 6000,
    rentOtherProperty: 18000,
    supplies: 3000,
    utilities: 1800,
  },
  specifiedService: true,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

export const PURCHASE_KEY = makeAssetAcquisitionFactKey("brightwater-practice");

/*
 * The asset purchase agreement: $140,000 for the practice of Brightwater
 * Bookkeeping LLC. The agreement lists the fair market value of each class
 * and the allocation that follows from them; it states no value for the
 * goodwill. The seller kept its furniture and equipment, and the practice
 * has no inventory. Brightwater was founded in 2009 and Norine is not related
 * to it, so the anti-churning rules exclude nothing, and she ran the practice
 * from the month of the purchase.
 */
export const purchase: AssetAcquisitionFactValue = {
  role: "purchaser",
  otherParty: {
    name: "Brightwater Bookkeeping LLC",
    identifyingNumber: "00-0008594",
    address: "77 East Mission Avenue, Suite 210",
    cityStateZip: "Spokane, WA 99202",
  },
  dateOfSale: "2025-04-01",
  totalConsideration: 140000,
  fairMarketValues: { I: 5000, II: 20000, III: 25000, VI: 60000 },
  allocationInWrittenDocument: true,
  fairMarketValuesAgreed: true,
  licenseOrAgreementWithSeller: false,
  businessId: LEDGER_ID,
  antiChurningExcluded: 0,
};

export const EARN_OUT_KEY = makeAssetAcquisitionFactKey("cedar-hollow-earn-out");

/*
 * A 2023 purchase of a small collection agency's receivables business, whose
 * price rose by $5,000 in 2025 under the agreement's earn-out: a supplemental
 * statement. The 2023 price, $45,000, was below the classes' value, so it
 * allocated nothing to goodwill, and the increase fills Class III up to its
 * purchase-date value. Class III is the agency's installment notes, and Norine
 * still holds every one of them, so the increase is basis and changes no 2025
 * line (irs-8594-inst-2025::sec::when-to-file::b10).
 */
export const earnOut: AssetAcquisitionFactValue = {
  role: "purchaser",
  otherParty: {
    name: "Cedar Hollow Collections Inc",
    identifyingNumber: "00-0018594",
    address: "1520 North Division Street",
    cityStateZip: "Spokane, WA 99207",
  },
  dateOfSale: "2023-09-15",
  totalConsideration: 45000,
  fairMarketValues: { I: 2000, II: 10000, III: 40000 },
  supplemental: {
    originalReturns: "2023 Form 1040",
    previouslyReported: { I: 2000, II: 10000, III: 33000 },
    considerationChange: 5000,
    reasons:
      "The 2023 purchase agreement adds $5,000 to the price if every purchased installment note is current on June 30, 2025. They were, and the buyer paid the $5,000 on July 15, 2025.",
    disposedBeforeChange: false,
  },
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 9000 }],
  ["2025-06", { date: "2025-06-16", amount: 9000 }],
  ["2025-09", { date: "2025-09-15", amount: 9000 }],
  ["2026-01", { date: "2026-01-15", amount: 9000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NORINE_USER_ID, taxYear: NORINE_TAX_YEAR, suffix, value });

export const norineFacts: TaxFactRow[] = [
  idFact("name.first", NORINE.firstName),
  idFact("name.last", NORINE.lastName),
  idFact("ssn", NORINE.ssn),
  idFact("dob", "08/14/1979"),
  idFact("address.street", NORINE.street),
  idFact("address.city", NORINE.city),
  idFact("address.state", NORINE.state),
  idFact("address.zip", NORINE.zip),
  idFact("occupation", "Bookkeeper"),
  idFact("phone", "509-555-0147"),
  fact("self_employment", LEDGER_KEY, ledger, `${VERBAL}: the practice's books.`),
  fact("other", PURCHASE_KEY, purchase, `${VERBAL}: the asset purchase agreement.`),
  fact(
    "other",
    EARN_OUT_KEY,
    earnOut,
    `${VERBAL}: the 2023 agreement, the 2023 Form 8594 and the earn-out payment.`,
  ),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
