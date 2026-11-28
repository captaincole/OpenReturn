/*
 * A made-up single filer (README.md): every name, number and address is
 * invented. Leya Calderwick runs a music lesson studio in Eureka. The
 * studio's disabled access expenditures and its 2024 receipts are what she
 * states from the studio's books and the invoices; no official form holds
 * them. The partnership's California credit is stated as its Schedule K-1
 * (565) prints it; the K-1's income is left out, because the engine has no
 * California K-1, so the scenario tests the credit alone.
 */

import {
  CA_DISABLED_ACCESS_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  DISABLED_ACCESS_KEYS,
  ESTIMATED_TAX_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCaDisabledAccessPassThroughFactKey,
  makeDisabledAccessFactKey,
  makeEstimatedTaxPaymentFactKey,
  type BusinessFactValue,
  type CaDisabledAccessPassThroughFactValue,
  type DatedAmountFactValue,
  type DisabledAccessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const LEYA_USER_ID = "leya-synthetic";
export const LEYA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Stated by Leya, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: LEYA_USER_ID,
  taxYear: LEYA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { street: "1817 Buhne Street", city: "Eureka", state: "CA", zip: "95501" };

const STUDIO_KEY = makeBusinessFactKey("calderwick-music");

/* Her music lesson studio (Schedule C), in a storefront built in 1962. */
const studio: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Music lessons",
  code: "611600",
  name: "Calderwick Music Studio",
  address: { street: "412 Second Street", city: "Eureka", state: "CA", zip: "95501" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 66500,
  expenses: {
    advertising: 800,
    // Line 11 before the credit: holds the $220 interpreter.
    contractLabor: 2600,
    insurance: 1200,
    office: 600,
    rentOtherProperty: 14400,
    // Line 21 before the credit: holds the $520 entrance ramp.
    repairs: 1900,
    supplies: 3000,
    utilities: 2100,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/* Removing a barrier: a ramp over the storefront's front step (line 1). */
const ramp: DisabledAccessFactValue = {
  businessKey: STUDIO_KEY,
  expenditures: 520,
  deductedOn: "repairs",
};

/* A sign language interpreter for a deaf student's lessons and recital (line 1). */
const interpreter: DisabledAccessFactValue = {
  businessKey: STUDIO_KEY,
  expenditures: 220,
  deductedOn: "contractLabor",
};

/* Line 5: the partnership that owns her storefront's building made its shared entrance accessible. */
const passThrough: CaDisabledAccessPassThroughFactValue = {
  entityName: "Old Town Second Street Partners",
  entityId: "202110517734",
  credit: 40,
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 1000 }],
  ["2025-06", { date: "2025-06-16", amount: 1000 }],
  ["2025-09", { date: "2025-09-15", amount: 1000 }],
  ["2026-01", { date: "2026-01-15", amount: 1000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: LEYA_USER_ID, taxYear: LEYA_TAX_YEAR, suffix, value });

export const leyaFacts: TaxFactRow[] = [
  idFact("name.first", "Leya"),
  idFact("name.last", "Calderwick"),
  idFact("ssn", "400-00-3548"),
  idFact("dob", "08/19/1986"),
  idFact("address.street", HOME.street),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Humboldt"),
  idFact("occupation", "Music teacher"),
  idFact("phone", "707-555-0162"),
  fact("self_employment", STUDIO_KEY, studio, `${VERBAL}: the studio's books.`),
  fact(
    "self_employment",
    makeDisabledAccessFactKey("entrance-ramp"),
    ramp,
    `${VERBAL}: the studio's books and the carpenter's invoice.`,
  ),
  fact(
    "self_employment",
    makeDisabledAccessFactKey("sign-interpreter"),
    interpreter,
    `${VERBAL}: the studio's books and the interpreter's invoices.`,
  ),
  fact(
    "self_employment",
    DISABLED_ACCESS_KEYS.priorYearGrossReceipts,
    49000,
    `${VERBAL}: 2024 Schedule C line 3.`,
  ),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: she owns the studio; no one classifies her as an employee.`,
  ),
  fact(
    "state_local_tax",
    makeCaDisabledAccessPassThroughFactKey("old-town-second-street"),
    passThrough,
    "Schedule K-1 (565) from Old Town Second Street Partners and its statement.",
  ),
  fact("other", CA_DISABLED_ACCESS_KEYS.carryover, 400, "Her filed 2024 FTB 3548, line 10."),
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
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalTax, 3600, `${VERBAL}: 2024 return.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 22400, `${VERBAL}: 2024 Form 1040.`),
  fact("estimated_payments", PRIOR_YEAR_KEYS.filedJointReturn, false, `${VERBAL}: single in 2024.`),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
];
