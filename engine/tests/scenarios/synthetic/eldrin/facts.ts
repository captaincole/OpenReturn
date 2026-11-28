/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: the farm, the leave policy and the employees are the
 * taxpayer's own answers from the books and the payroll records.
 */

import {
  PAID_LEAVE_POLICY_KEY,
  makeFarmFactKey,
  makePaidLeaveEmployeeFactKey,
  type FarmFactValue,
  type PaidLeaveEmployeeFactValue,
  type PaidLeavePolicyFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ELDRIN_USER_ID = "eldrin-integration";
export const ELDRIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-27T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ELDRIN_USER_ID,
  taxYear: ELDRIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ELDRIN = {
  taxpayer: { firstName: "Eldrin", lastName: "Halvorsen", ssn: "400-00-8995" },
  street: "7720 SW 80th Street",
  city: "Ocala",
  state: "FL",
  zip: "34476",
};

export const FARM_KEY = makeFarmFactKey("marion-oaks-hay");

/* A hay farm near Ocala with hired hands. */
const hayFarm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Hay farming",
  code: "111940",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: false,
  productSales: 180000,
  expenses: {
    fertilizersAndLime: 9000,
    gasolineFuelAndOil: 7500,
    laborHired: 64000,
    repairs: 5500,
    utilities: 2600,
  },
  newDepreciableProperty: false,
  w2WagesPaid: 64000,
  qualifiedPropertyUbia: 0,
};

/* The written policy: 8 weeks at 100% for a new child, 4 weeks at 75% for the other FMLA purposes. */
const POLICY: PaidLeavePolicyFactValue = {
  providesTwoWeeks: true,
  paysHalfOfNormalWages: true,
  nonInterferenceMet: true,
};

/* The payroll records: each farm hand's leave in 2025, the policy's rate and what the farm paid. */
export const EMPLOYEES: Record<string, PaidLeaveEmployeeFactValue> = {
  // A new child: 8 weeks at 100% of $18 an hour, 40 hours a week.
  "corin-ashby": {
    name: "Corin Ashby",
    employerKey: FARM_KEY,
    priorYearCompensation: 37440,
    normalHourlyWage: 18,
    leave: [
      {
        paymentRatePercent: 100,
        weeks: 8,
        hours: 320,
        wagesPaid: 5760,
        employedOneYearOrMore: true,
      },
    ],
  },
  // A serious health condition: 3 weeks at 75% of $16 an hour.
  "tavi-rendel": {
    name: "Tavi Rendel",
    employerKey: FARM_KEY,
    priorYearCompensation: 33280,
    normalHourlyWage: 16,
    leave: [
      {
        paymentRatePercent: 75,
        weeks: 3,
        hours: 120,
        wagesPaid: 1440,
        employedOneYearOrMore: true,
      },
    ],
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ELDRIN_USER_ID, taxYear: ELDRIN_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-27";
const PAYROLL = `${VERBAL}: the 2025 payroll records and the leave log kept for the credit.`;

export const eldrinFacts: TaxFactRow[] = [
  idFact("name.first", ELDRIN.taxpayer.firstName),
  idFact("name.last", ELDRIN.taxpayer.lastName),
  idFact("ssn", ELDRIN.taxpayer.ssn),
  idFact("dob", "02/14/1971"),
  idFact("address.street", ELDRIN.street),
  idFact("address.city", ELDRIN.city),
  idFact("address.state", ELDRIN.state),
  idFact("address.zip", ELDRIN.zip),
  idFact("occupation", "Farmer"),
  idFact("phone", "352-555-0147"),
  fact("self_employment", FARM_KEY, hayFarm, `${VERBAL}: the farm's books.`),
  fact("self_employment", PAID_LEAVE_POLICY_KEY, POLICY, `${VERBAL}: the written leave policy.`),
  ...Object.entries(EMPLOYEES).map(([slug, value]) =>
    fact("self_employment", makePaidLeaveEmployeeFactKey(slug), value, PAYROLL),
  ),
];
