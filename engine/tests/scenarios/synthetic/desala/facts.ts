/*
 * A made-up married couple (README.md): every name and amount is invented. The
 * REIT fund's 1099-DIV is a document (docs/, made by generate-docs.ts); the W-2
 * facts are the boxes as the form would print them; the business and the
 * carryforward are Desala's own answers, from the shop's books and last year's
 * Form 8995-A.
 */

import {
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  SPOUSE_KEYS,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type DividendFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DESALA_USER_ID = "desala-synthetic";
export const DESALA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const VERBAL = "Verbal, 2026-12-01";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DESALA_USER_ID,
  taxYear: DESALA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DESALA = {
  taxpayer: { firstName: "Desala", lastName: "Tarrowind", ssn: "400-00-8995" },
  spouse: { firstName: "Halvor", lastName: "Tarrowind", ssn: "400-00-8996" },
  street: "2718 Juniper Bend Drive",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = {
  line1: DESALA.street,
  city: DESALA.city,
  state: DESALA.state,
  zip: DESALA.zip,
};

/* Desala's furniture restoration shop: a service, no inventory, not a specified service. */
export const restorationShop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Furniture restoration and repair",
  code: "811420",
  name: "Tarrowind Furniture Restoration",
  ein: "00-0008995",
  address: { street: "1406 East Cesar Chavez Street", city: "Austin", state: "TX", zip: "78702" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 520000,
  expenses: {
    insurance: 12000,
    rentOtherProperty: 36000,
    supplies: 140000,
    utilities: 8000,
    wages: 60000,
  },
  specifiedService: false,
  w2WagesPaid: 60000,
  qualifiedPropertyUbia: 200000,
};

/* Halvor's W-2 (made up): a hospital administrator on salary. */
const halvorW2: W2FactValue = {
  owner: "spouse",
  employerName: "Barton Creek Regional Hospital",
  employerEin: "00-0008996",
  employerAddress: { line1: "4500 Mopac Expressway", city: "Austin", state: "TX", zip: "78746" },
  employee: {
    firstName: DESALA.spouse.firstName,
    lastName: DESALA.spouse.lastName,
    ssn: DESALA.spouse.ssn,
    address,
  },
  box1: 380000,
  box2: 96000,
  box3: 176100,
  box4: 10918.2,
  box5: 380000,
  box6: 7130,
};

/* The couple's REIT fund: every dividend is a section 199A dividend (box 5). */
export const reitFundDividends: DividendFactValue = {
  payerName: "Larkfield Realty Income Fund",
  payerTin: "00-0089950",
  box1a: 3000,
  box5: 3000,
};

/* Last year's Form 8995-A line 40: a PTP loss carried forward. */
export const REIT_PTP_LOSS_CARRYFORWARD = 5000;

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 18000 }],
  ["2025-06", { date: "2025-06-16", amount: 18000 }],
  ["2025-09", { date: "2025-09-15", amount: 18000 }],
  ["2026-01", { date: "2026-01-15", amount: 18000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DESALA_USER_ID, taxYear: DESALA_TAX_YEAR, suffix, value });

export const desalaFacts: TaxFactRow[] = [
  idFact("name.first", DESALA.taxpayer.firstName),
  idFact("name.last", DESALA.taxpayer.lastName),
  idFact("ssn", DESALA.taxpayer.ssn),
  idFact("dob", "03/09/1978"),
  idFact("address.street", DESALA.street),
  idFact("address.city", DESALA.city),
  idFact("address.state", DESALA.state),
  idFact("address.zip", DESALA.zip),
  idFact("occupation", "Furniture restorer"),
  idFact("phone", "512-555-0189"),
  fact("identity", SPOUSE_KEYS.firstName, DESALA.spouse.firstName, "Stated by Desala."),
  fact("identity", SPOUSE_KEYS.lastName, DESALA.spouse.lastName, "Stated by Desala."),
  fact("identity", SPOUSE_KEYS.occupation, "Hospital administrator", "Stated by Halvor."),
  fact("identity", SPOUSE_KEYS.ssn, DESALA.spouse.ssn, "Halvor's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "11/21/1976", "Stated by Halvor."),
  fact(
    "self_employment",
    makeBusinessFactKey("tarrowind-furniture-restoration"),
    restorationShop,
    `${VERBAL}: the shop's books and fixed asset list.`,
  ),
  fact(
    "wages",
    makeW2FactKey("barton-creek"),
    halvorW2,
    "W-2 from Barton Creek Regional Hospital.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("larkfield-realty"),
    reitFundDividends,
    "1099-DIV from Larkfield Realty Income Fund.",
  ),
  fact(
    "investment_income",
    QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
    REIT_PTP_LOSS_CARRYFORWARD,
    `${VERBAL}: last year's Form 8995-A line 40.`,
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
